import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// The belly in the emergency department: pain, appendix and bile, bleeding, bowel and vessels.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `ab-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `ab-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `ab-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));
/** Cases are written with the right answer first; this turns the choices so that its place changes from step to step. */
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const n = s.choices.length; const r = (i * 2 + k + 1) % n; return { ...s, choices: [...s.choices.slice(r), ...s.choices.slice(0, r)] }; }) });

const sources: Source[] = [
  S('afp23', 'Acute abdominal pain in adults: evaluation and diagnosis. Am Fam Physician 2023', 2023, 'https://www.aafp.org/pubs/afp/issues/2023/0600/acute-abdominal-pain-adults.html'),
  S('old', 'Lyon C, Clark DC. Diagnosis of acute abdominal pain in older patients. Am Fam Physician 2006', 2006, 'https://www.aafp.org/pubs/afp/issues/2006/1101/p1537.html'),
  S('child', 'Reust CE, Williams A. Acute abdominal pain in children. Am Fam Physician 2016', 2016, 'https://www.aafp.org/pubs/afp/issues/2016/0515/p830.html', 'the 2024 update could not be read'),
  S('opioid', 'Manterola C and others. Analgesia in patients with acute abdominal pain. Cochrane 2011', 2011, 'https://doi.org/10.1002/14651858.CD005660.pub3', 'abstract only'),
  S('bundy', 'Bundy DG and others. Does this child have appendicitis? JAMA 2007', 2007, 'https://doi.org/10.1001/jama.298.4.438', 'abstract only'),
  S('afpapp', 'Acute appendicitis: efficient diagnosis and management. Am Fam Physician 2018', 2018, 'https://www.aafp.org/pubs/afp/issues/2018/0701/p25.html'),
  S('films', 'Nelms DW, Kann BR. Imaging modalities for evaluation of intestinal obstruction. Clin Colon Rectal Surg 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8292005'),
  S('acepapp', 'ACEP clinical policy: suspected appendicitis in the emergency department. 2023', 2023, 'https://www.acep.org/siteassets/sites/acep/media/clinical-policies/appendicitis2023.pdf'),
  S('pas', 'Samuel M. Pediatric appendicitis score. J Pediatr Surg 2002', 2002, 'https://doi.org/10.1053/jpsu.2002.32893', 'abstract only'),
  S('pasgold', 'Goldman RD and others. Prospective validation of the pediatric appendicitis score. J Pediatr 2008', 2008, 'https://doi.org/10.1016/j.jpeds.2008.01.033', 'abstract only'),
  S('pasbhatt', 'Bhatt M and others. Validation of the pediatric appendicitis score in a Canadian emergency department. Acad Emerg Med 2009', 2009, 'https://doi.org/10.1111/j.1553-2712.2009.00445.x', 'abstract only'),
  S('parc', 'Kharbanda AB and others. Pediatric appendicitis risk calculator (pARC). Pediatrics 2018', 2018, 'https://doi.org/10.1542/peds.2017-2699', 'abstract only'),
  S('ohle', 'Ohle R and others. The Alvarado score for predicting acute appendicitis: systematic review. BMC Med 2011', 2011, 'https://doi.org/10.1186/1741-7015-9-139', 'abstract only'),
  S('time', 'Bickell NA and others. How time affects the risk of rupture in appendicitis. J Am Coll Surg 2006', 2006, 'https://doi.org/10.1016/j.jamcollsurg.2005.11.016', 'abstract only'),
  S('young', 'Almaramhy HH. Acute appendicitis in young children less than 5 years. Ital J Pediatr 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5347837'),
  S('coda', 'CODA Collaborative. Antibiotics versus appendectomy for appendicitis. N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa2014320', 'abstract only'),
  S('coda2', 'American College of Surgeons. CODA trial: longer-term outcomes', 2021, 'https://www.facs.org/for-medical-professionals/news-publications/news-and-articles/press-releases/2021/coda-study-102521/', 'news release on the N Engl J Med 2021 letter'),
  S('appac', 'APPAC trial: antibiotics for uncomplicated appendicitis, ten-year follow-up. JAMA 2026', 2026, 'https://doi.org/10.1001/jama.2025.25921', 'abstract only'),
  S('appy', 'Appendicectomy versus antibiotics in children: international randomised trial. Lancet 2025', 2025, 'https://doi.org/10.1016/S0140-6736(24)02420-6', 'abstract only'),
  S('mwpsc', 'Minneci PC and others. Nonoperative management or surgery in children with uncomplicated appendicitis. JAMA 2020', 2020, 'https://doi.org/10.1001/jama.2020.10888', 'abstract only'),
  S('wses25', 'World Society of Emergency Surgery. Jerusalem guidelines on appendicitis, 2025 edition. JAMA Surg 2026', 2026, 'https://doi.org/10.1001/jamasurg.2025.6218', 'abstract only'),
  S('idsa', 'Solomkin JS and others. Complicated intra-abdominal infection in adults and children. Clin Infect Dis 2010', 2010, 'https://academic.oup.com/cid/article/50/2/133/327316', 'the 2024 update covers risk, imaging and cultures, not doses'),
  S('tgchol', 'Kiriyama S and others. Tokyo criteria and severity grading of acute cholangitis (kept unchanged in 2018)', 2012, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3429782/'),
  S('tgcyst', 'Yokoe M and others. Tokyo criteria and severity grading of acute cholecystitis (kept unchanged in 2018)', 2012, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3429769/'),
  S('tg18', 'Miura F and others. Tokyo Guidelines 2018: flowchart for acute cholangitis. J Hepatobiliary Pancreat Sci 2018', 2018, 'https://doi.org/10.1002/jhbp.509', 'abstract only'),
  S('tg18c', 'Okamoto K and others. Tokyo Guidelines 2018: flowchart for acute cholecystitis. J Hepatobiliary Pancreat Sci 2018', 2018, 'https://doi.org/10.1002/jhbp.516', 'abstract only'),
  S('sono', 'ACEP Sonoguide. Gallbladder', 2020, 'https://www.acep.org/sonoguide/basic/gallbladder'),
  S('ruqmeta', 'Kiewiet JJ and others. Imaging in acute cholecystitis: meta-analysis. Radiology 2012', 2012, 'https://doi.org/10.1148/radiol.12111561', 'abstract only'),
  S('murphy', 'Trowbridge RL and others. Does this patient have acute cholecystitis? JAMA 2003', 2003, 'https://doi.org/10.1001/jama.289.1.80', 'abstract only'),
  S('acgap', 'American College of Gastroenterology guideline: management of acute pancreatitis. Am J Gastroenterol 2024', 2024, 'https://doi.org/10.14309/ajg.0000000000002645'),
  S('waterfall', 'De-Madaria E and others. Aggressive or moderate fluid resuscitation in acute pancreatitis (WATERFALL). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2202884', 'abstract only'),
  S('srygley', 'Srygley FD and others. Does this patient have a severe upper gastrointestinal bleed? JAMA 2012', 2012, 'https://doi.org/10.1001/jama.2012.253', 'abstract only'),
  S('gbs', 'Glasgow-Blatchford score table. Scand J Trauma Resusc Emerg Med 2015', 2015, 'https://sjtrem.biomedcentral.com/articles/10.1186/s13049-015-0194-z/tables/1', 'table of the score by Blatchford, Lancet 2000'),
  S('stanley', 'Stanley AJ and others. Comparison of risk scores for upper gastrointestinal bleeding. BMJ 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5217768'),
  S('acgu', 'American College of Gastroenterology guideline: upper gastrointestinal and ulcer bleeding, 2021', 2021, 'https://www.mdcalc.com/guidelines/10362/acg/upper-gastrointestinal-ulcer-bleeding', 'summary of the guideline'),
  S('ulcer', 'Tarasconi A and others. Perforated and bleeding peptic ulcer: WSES guidelines. World J Emerg Surg 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6947898/'),
  S('villa', 'Villanueva C and others. Transfusion strategies for acute upper gastrointestinal bleeding. N Engl J Med 2013', 2013, 'https://doi.org/10.1056/NEJMoa1211801', 'abstract only'),
  S('haltit', 'HALT-IT trial collaborators. Tranexamic acid in gastrointestinal bleeding. Lancet 2020', 2020, 'https://doi.org/10.1016/S0140-6736(20)30848-5', 'abstract only'),
  S('lau', 'Lau JYW and others. Timing of endoscopy for acute upper gastrointestinal bleeding. N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa1912484', 'abstract only'),
  S('varix', 'Mohanty A, Garcia-Tsao G. Management of acute variceal bleeding. Clin Liver Dis 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11216663'),
  S('nhschild', 'NHS Lothian. Paediatric significant upper gastrointestinal bleeding guideline', 2023, 'https://www.rightdecisions.scot.nhs.uk/paediatric-guidelines-in-development/gastroenterology/paediatric-significant-upper-gastrointestinal-bleeding/paediatric-significant-upper-gastrointestinal-bleeding-guideline', 'hospital guideline'),
  S('rch', 'Royal Children’s Hospital Melbourne. Acute management of an oesophageal variceal bleed', 2023, 'https://rch.org.au/rchcpg/hospital_clinical_guideline_index/Acute_management_of_an_oesophageal_variceal_bleed', 'hospital guideline'),
  S('ugichild', 'Kocic M and others. Age-specific causes of upper gastrointestinal bleeding in children. World J Gastroenterol 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10768410/'),
  S('meckel', 'Tc-99m scan for pediatric bleeding Meckel diverticulum: meta-analysis. J Pediatr (Rio J) 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10492155'),
  S('oakland', 'Oakland score in 8,283 emergency department patients. Int J Emerg Med 2025', 2025, 'https://doi.org/10.1186/s12245-025-00815-5'),
  S('lgib', 'Acute lower GI bleeding: guidelines from the American College of Gastroenterology. Am Fam Physician 2024', 2024, 'https://www.aafp.org/afp/2024/0300/practice-guidelines-acute-lower-gi-bleeding', 'summary of the 2023 guideline'),
  S('acc', 'Tomaselli GF and others. ACC pathway on bleeding with oral anticoagulants. J Am Coll Cardiol 2020', 2020, 'https://www.jacc.org/doi/10.1016/j.jacc.2020.04.053'),
  S('andexxa', 'FDA. Revocation of the Andexxa biologics license. Federal Register 2026', 2026, 'https://public-inspection.federalregister.gov/2026-24603.pdf'),
  S('sbo', 'Bologna guidelines for adhesive small bowel obstruction, 2017 update. World J Emerg Surg 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6006983/'),
  S('sbous', 'Taylor MR, Lalani N. Adult small bowel obstruction: evidence-based diagnostics. Acad Emerg Med 2013', 2013, 'https://doi.org/10.1111/acem.12150', 'abstract only'),
  S('volvulus', 'Tian BWCA and others. WSES guidelines on sigmoid volvulus. World J Emerg Surg 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10186802/'),
  S('hernia', 'Birindelli A and others. Emergency repair of complicated abdominal wall hernias: WSES guidelines. World J Emerg Surg 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5545868'),
  S('ami', 'Bala M and others. Acute mesenteric ischemia: updated WSES guidelines. World J Emerg Surg 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9580452/'),
  S('amidx', 'Cudnik MT and others. The diagnosis of acute mesenteric ischemia: meta-analysis. Acad Emerg Med 2013', 2013, 'https://doi.org/10.1111/acem.12254', 'abstract only'),
  S('schoots', 'Schoots IG and others. Survival after acute mesenteric ischaemia by cause. Br J Surg 2004', 2004, 'https://doi.org/10.1002/bjs.4459', 'abstract only'),
  S('svs', 'Society for Vascular Surgery practice guidelines on abdominal aortic aneurysm, 2018', 2018, 'https://vascular.org/sites/files/2022-02/SVS_Guideline_AAA_Slides_0.pdf', 'official slides; rupture rates from the full text, J Vasc Surg 2018'),
  S('rubano', 'Rubano E and others. ED bedside ultrasonography for abdominal aortic aneurysm. Acad Emerg Med 2013', 2013, 'https://doi.org/10.1111/acem.12080', 'abstract only'),
  S('improve', 'IMPROVE trial. Endovascular or open repair strategy for ruptured aneurysm. BMJ 2014', 2014, 'https://doi.org/10.1136/bmj.f7661', 'abstract only'),
  S('nice', 'NICE NG156 evidence review: permissive hypotension in ruptured aneurysm', 2020, 'https://nice.org.uk/guidance/ng156/evidence/q-permissive-hypotension-during-transfer-of-people-with-ruptured-abdominal-aortic-aneurysm-to-regional-vascular-services-pdf-255167681373'),
  S('divert', 'Peery AF and others. AGA practice update: medical management of colonic diverticulitis. Gastroenterology 2021', 2021, 'https://doi.org/10.1053/j.gastro.2020.09.059', 'abstract only'),
];

/* ═════════════ 1. belly-pain ═════════════ */
const pain: Topic = {
  id: 'belly-pain', name: 'Belly pain by place, age and sex', short: 'Belly pain', pillar: 'belly', hue: 32, icon: 'Stethoscope',
  oneLiner: 'Where it hurts gives you the list. Age, sex and pregnancy reorder it. The exam and the clock tell you who needs the surgeon.',
  bigIdeas: [
    'Pain that starts vague in the midline and then sharpens in one spot has reached the lining of the belly.',
    'First name the killers: ruptured aneurysm, ectopic pregnancy, dead bowel, perforation, heart attack.',
    'Every patient who could be pregnant gets a pregnancy test before a scan is chosen.',
    'The older the patient, the quieter the belly. Scan early after 65.',
    'Treat the pain first. Opioids do not hide the diagnosis in adults or children.',
    'No diagnosis is a fair result when it comes with a fixed recheck time.',
  ],
  tools: ['belly-map', 'belly-desk', 'film-belly'],
  facts: [
    F('Words to know', '- **Visceral pain**: dull, midline, hard to point at, from a stretched or starved organ.\n- **Parietal pain**: sharp and exact, from the lining of the belly wall.\n- **Referred pain**: felt far from the source, along shared nerves.\n- **Peritonitis**: inflamed lining. **Guarding** is tensed muscle, **rigidity** is muscle that cannot relax, **rebound** is pain on letting go.', ['afp23', 'child']),
    F('Why the pain moves', 'Gut nerves from both sides enter the cord together, so an inflamed organ hurts in the midline: upper belly for stomach and bile, navel for small bowel and appendix, lower belly for colon. When the inflammation touches the lining, body-wall nerves point to the exact spot.', ['afpapp', 'afp23']),
    F('The minutes before the diagnosis', 'Shock, a rigid belly, or pain far worse than the exam changes the order of work.\n- Monitor, two lines, blood type, lactate\n- Bedside ultrasound of the aorta, the pelvis and for free fluid\n- Call the surgeon before the scan\n- ECG for upper belly pain in anyone at risk: an inferior heart attack can present as belly pain ([[acute-coronary]])', ['old', 'afp23']),
    F('What adults turn out to have', 'In a large US emergency study the top diagnoses were gastroenteritis (10.8%) and nonspecific pain (10.4%). Then gallstones 4.5%, kidney stones 4.3%, diverticulitis 3.8% and appendicitis 3.8%. Write "gastroenteritis" only when there is diarrhea: vomiting with pain alone is a common early disguise.', ['afp23']),
    F('Test for pregnancy, always', 'Test every premenopausal woman and every girl past puberty with belly pain, whatever contraception she uses. A positive test moves ectopic pregnancy to the top and ultrasound ahead of CT: see [[early-pregnancy]] and [[late-pregnancy]].', ['afp23']),
    F('After 65 the belly goes quiet', 'More than half of older ED patients with belly pain are admitted and 20 to 33% need surgery at once.\n- With peritonitis they show rebound or guarding half as often.\n- With appendicitis only 23% pass 37.7°C (100°F).\n- With cholecystitis 41% have a normal white count and 5% have no pain.\nCT with contrast early is reasonable even with a mild exam.', ['old', 'afp23']),
    F('Children by age', '- **0 to 4 years**: intussusception, malrotation, hernia, Meckel diverticulum. Green vomit is surgical until shown otherwise ([[child-vomiting]]).\n- **5 to 11 years**: appendicitis, constipation, IgA vasculitis (purple spots on the legs, also darker or gray-brown on dark skin).\n- **12 to 18 years**: appendicitis, torsion of ovary or testis, pregnancy, pelvic infection, bowel inflammation.\nExamine the genitals and the hernia sites in every child.', ['child']),
    F('The cause may be outside the belly', '- Chest: inferior heart attack, lower-lobe pneumonia, a clot in the lung (Cardio Master covers it)\n- Metabolic: diabetic ketoacidosis ([[dka-hhs]]), adrenal crisis\n- Throat: strep pharyngitis in a child\n- Scrotum: torsion, often reported as belly pain ([[testicle-groin]])\n- Skin: shingles before the rash\nIn patients over 65 about 10% had a respiratory cause.', ['afp23', 'child', 'old']),
    F('Treat the pain now', 'Eight adult trials found no rise in wrong diagnoses or wrong decisions when opioids were given before the workup, and the pediatric advice is the same. Doses are in [[pain-relief]]. Examine again after the drug: the tenderness that stays is the tenderness that counts.', ['opioid', 'child']),
    F('Which picture', '- **Ultrasound first**: right upper belly, pelvis, any child, any pregnancy, suspected aneurysm at the bedside\n- **CT with IV contrast first**: adult right lower, left lower, left upper or spread-out pain\n- **CT angiography**: suspected dead bowel or leaking aorta\n- **Plain film**: only for obstruction, free air or a swallowed object when CT is not at hand', ['afp23']),
    F('Reading a plain film', 'Small bowel lies centrally, with folds crossing the whole width: dilated above 2.5 to 3 cm. Colon frames the edges, with folds that stop partway: dilated above 6 cm, or 9 cm at the cecum. Free air is a dark crescent under the diaphragm on an upright chest film. A normal film rules out neither obstruction nor perforation.', ['films', 'ulcer']),
    F('Going home without a diagnosis', 'Fair when the vital signs are normal, pain is controlled, the belly is soft on a second exam and the patient can drink. Book a repeat exam in 24 to 48 hours, sooner for possible early appendicitis: up to 30% of children get a different diagnosis at the recheck. Return at once for worse or moving pain, fever, green or bloody vomit, blood in the stool or fainting.', ['child']),
  ],
  traps: [
    'Calling vomiting with pain and no diarrhea "gastroenteritis".',
    'Trusting a soft belly and normal white count at age 80.',
    'Holding back analgesia until the surgeon comes.',
    'Ordering CT before the pregnancy test is back.',
    'Not looking at the scrotum of a boy with lower belly pain.',
    'Writing "constipation" on a film full of stool in a child who is tender in one spot.',
  ],
};
const painQ: Question[] = [
  Q('belly-pain', 1, 'A 28-year-old woman with a contraceptive implant has 6 hours of right lower belly pain. Pulse 88, pressure 118/74. The CT slot is free now. What comes first?', ['CT with IV contrast', 'Pregnancy test', 'Alvarado score', 'White cell count'], 1, 'Every premenopausal woman with acute belly pain needs a pregnancy test, including those with reliable contraception. A positive test changes both the leading diagnosis and the picture you choose. A score or a white count does neither, and CT first exposes a possible pregnancy.', ['afp23']),
  Q('belly-pain', 2, 'An 81-year-old man has 10 hours of vague belly pain. Temperature 37.2°C, white cells 8,900, mild tenderness, no guarding. Which reading is right?', ['Low risk: no fever, no guarding', 'Constipation until shown otherwise', 'Peritonitis is ruled out', 'Still high risk, image today'], 3, 'Older people with peritonitis show rebound or guarding half as often, few with appendicitis run a fever, and up to a third of older ED patients need surgery at once. A mild exam and normal white count cannot make him low risk.', ['old', 'afp23']),
  Q('belly-pain', 3, 'A 9-year-old boy is crying with belly pain, 8 out of 10. The surgeon will be there in an hour. The parent asks for pain relief. What do you do?', ['Give an opioid now, examine again', 'Wait for the surgeon, since it may mask the signs', 'Only oral acetaminophen', 'Phone the surgeon for permission first', 'Give a sedative instead'], 0, 'Opioids for severe pain do not delay or blur the diagnosis in children, and the adult trials agree. Waiting for the surgeon leaves the child in pain with no gain in accuracy. A sedative does not treat pain and does cloud the exam.', ['child', 'opioid']),
  Q('belly-pain', 4, 'A 6-year-old has belly pain, fever 39°C (102.2°F), headache and swollen neck glands. The belly is soft. Which quick look is most likely to give the cause?', ['Plain film for the amount of stool', 'Stool culture', 'The throat, with a strep test', 'CT of the abdomen with contrast'], 2, 'Strep pharyngitis is a classic cause of belly pain in school-age children, and fever at the very start points away from a surgical belly. A film or CT adds radiation without a question to answer. Still examine for right lower tenderness.', ['child']),
  Q('belly-pain', 5, 'A 14-year-old boy reports sudden left lower belly pain and vomits twice. The belly is soft. He looks embarrassed when asked for more. What must you not leave out?', ['Lipase', 'Exam of the scrotum', 'Stool test for blood', 'Plain film of the abdomen'], 1, 'Torsion of the testis is often reported as lower belly pain, and boys may not volunteer the scrotal pain. The testis is lost within hours. None of the other tests can find it.', ['child']),
  Q('belly-pain', 6, 'A 58-year-old man with diabetes has upper belly pain, sweating and nausea for 2 hours. No tenderness. Which test belongs in the first 10 minutes?', ['Upper endoscopy', 'Right upper quadrant scan', 'Lipase', 'CT with contrast', 'Twelve-lead ECG'], 4, 'An inferior heart attack can present as upper belly pain with nausea, and an exam that shows no tenderness fits the heart better than the belly. The ECG takes minutes. The other tests may follow once the heart is cleared.', ['old']),
  Q('belly-pain', 7, 'An adult has pain and guarding in the left lower belly, normal kidney function and a negative pregnancy test. Which first picture fits?', ['Upright plain film', 'Ultrasound of the colon', 'MRI without contrast', 'CT with IV contrast'], 3, 'For lower quadrant or spread-out pain in adults, CT with IV contrast is the first choice. Ultrasound leads for the right upper belly, the pelvis, children and pregnancy. A plain film misses diverticulitis.', ['afp23']),
];
const painC = C('belly-pain', [
  ['Visceral pain', 'Dull midline pain from a stretched, inflamed or starved organ. Hard to point at.'],
  ['Parietal pain', 'Sharp, exact pain from the inflamed lining of the belly wall. Worse with movement.'],
  ['Rigidity versus guarding', 'Guarding: muscle tensed at the touch. Rigidity: muscle that cannot relax. Rigidity means peritonitis.'],
  ['Shoulder-tip pain with belly pain', 'Irritated diaphragm: blood, pus or air below it.'],
  ['Who needs a pregnancy test', 'Every premenopausal patient with a uterus and acute belly pain, contraception or not.'],
  ['First picture: right upper belly', 'Ultrasound.'],
  ['First picture: adult right or left lower belly', 'CT with IV contrast, after the pregnancy test.'],
  ['Upper limits of bowel width on a film', 'Small bowel 2.5 to 3 cm, colon 6 cm, cecum 9 cm.'],
  ['Fever in older adults with appendicitis', 'Only 23% go above 37.7°C (100°F).'],
  ['When to re-examine undiagnosed belly pain', 'In 24 to 48 hours, sooner if the pain grows or moves.'],
]);
const painCases: CaseFile[] = [
  { id: 'case-belly-pain-1', topic: 'belly-pain', title: 'The stomach bug without diarrhea', setting: 'General ED, 9 pm. Mateo, 7 years, 24 kg, light brown skin. Pain since breakfast, vomited three times. His sister had diarrhea last week.', src: ['ab-child', 'ab-bundy', 'ab-opioid', 'ab-acepapp'], takeaway: 'Pain first, vomiting second and no diarrhea is not a stomach bug. Look for one sore spot, treat the pain, and scan with ultrasound.',
    steps: [
      { prompt: 'The triage note says gastroenteritis. Which question tests that label best?', data: data([['HR', '118', 'high'], ['Temp', '38.2°C', 'high'], ['Stools today', 'one, formed']]), choices: [
        { text: 'Which came first, pain or vomiting?', correct: true, feedback: 'Right. Pain came 5 hours before the first vomit, and there is no diarrhea. That order fits appendicitis.' },
        { text: 'What did the family eat at dinner last night?', feedback: 'A shared meal may explain a bug, but this child has no diarrhea and the pain leads.' },
        { text: 'Has he had stomach bugs like this before?', feedback: 'It does not change today. The order of the symptoms does.' },
      ] },
      { prompt: 'He lies still and says it hurts "here", at the navel this morning, lower right now. He rates it 7 of 10. What now?', choices: [
        { text: 'Analgesia now, then examine again', correct: true, feedback: 'Right. Severe pain earns an opioid, and it does not blur the diagnosis in children.' },
        { text: 'Hold analgesia until the surgeon has seen him', feedback: 'Eight adult trials and the pediatric advice agree: no gain in accuracy, only a child in pain.' },
        { text: 'A laxative, then see how he feels', feedback: 'He has pain that moved, fever and one sore spot. Constipation is not the working diagnosis.' },
      ] },
      { prompt: 'After the drug he is calm. The right lower belly is still tender and he will not hop. Next exam step before any picture?', choices: [
        { text: 'Hernia sites, scrotum, skin of the legs, throat and lung bases', correct: true, feedback: 'Right. Torsion, a stuck hernia, IgA vasculitis, strep and pneumonia all pose as belly pain at this age.' },
        { text: 'A rectal exam', feedback: 'It is unpleasant and rarely changes the plan here. Look outside the belly first.' },
        { text: 'Deep pressure and quick release, repeated in all four quarters of the belly', feedback: 'Gentle tapping or a hop shows the same sign with less pain.' },
      ] },
      { prompt: 'All of that is normal. White cells 15,200, neutrophils 12,100. Which picture?', choices: [
        { text: 'Ultrasound of the right lower belly', correct: true, feedback: 'Right. ACEP puts ultrasound first in children when it is available and reliable. If the appendix is not seen, the scan is undecided, not negative.' },
        { text: 'CT with oral and IV contrast', feedback: 'Radiation he may not need. And oral contrast adds time, not accuracy.' },
        { text: 'Plain film for stool load', feedback: 'Stool on a film is common and explains nothing about a tender, febrile child.' },
      ] },
    ] },
  { id: 'case-belly-pain-2', topic: 'belly-pain', title: 'A mild belly at 84', setting: 'Community ED. Mrs. Okafor, 84, dark brown skin, takes metoprolol and prednisone 10 mg. "A little ache" since last night.', src: ['ab-old', 'ab-afp23', 'ab-ulcer'], takeaway: 'Steroids, beta blockers and age mute the belly and the pulse. Image on risk, not on tenderness.',
    steps: [
      { prompt: 'The belly is mildly tender all over, with no guarding. How do you rate her?', data: data([['HR', '84'], ['BP', '108/62', 'low'], ['Temp', '36.9°C'], ['RR', '24', 'high'], ['White cells', '9,400']]), choices: [
        { text: 'High risk: the drugs hide the signs', correct: true, feedback: 'Right. Metoprolol caps the pulse, prednisone blunts pain and fever, and her breathing rate is up. A pressure of 108 may be low for her.' },
        { text: 'Low risk: the vital signs are nearly normal', feedback: 'Respiratory rate 24 is not normal, and a beta blocker makes 84 meaningless.' },
        { text: 'Undecided until the urine result is back', feedback: 'White cells in the urine are common at 84 and would only give a false answer.' },
      ] },
      { prompt: 'Two quick bedside tests, please.', choices: [
        { text: 'ECG and ultrasound of the aorta', correct: true, feedback: 'Right. Both take minutes and both catch killers: heart attack and aneurysm. Hers are normal.' },
        { text: 'Urine dipstick and glucose', feedback: 'Fine to have, but neither finds what kills at this age.' },
        { text: 'Stool test for blood and rectal temperature', feedback: 'Neither will change the next hour.' },
      ] },
      { prompt: 'Lactate is 3.4 mmol/L. An upright chest film shows no free air. What does the film mean?', data: data([['Lactate', '3.4 mmol/L', 'high'], ['Creatinine', '1.3 mg/dL', 'high']]), choices: [
        { text: 'Little: it misses many perforations', correct: true, feedback: 'Right. Free air shows in 30 to 85% of perforated ulcers. Go to CT.' },
        { text: 'Perforation is ruled out', feedback: 'The film misses a large share. Do not stop here.' },
        { text: 'She needs a repeat film in 6 hours to be sure', feedback: 'Each hour of delay to surgery costs survival. CT now.' },
      ] },
      { prompt: 'CT with contrast shows free air and fluid by the stomach. What now?', choices: [
        { text: 'Antibiotics, fluid, surgeon at the bedside', correct: true, feedback: 'Right. Perforated ulcer: broad antibiotics at once and surgery as soon as possible. In the Danish register each hour of delay lowered survival by 2.4%. She also needs a stress-dose steroid plan.' },
        { text: 'High-dose acid blocker and a night of watching', feedback: 'Routine non-operative care is advised against, above all past 70.' },
        { text: 'Endoscopy to close the hole', feedback: 'Free air with fluid in an ill patient is a surgical problem.' },
      ] },
    ] },
];
/* ═════════════ 2. appendix-biliary ═════════════ */
const appy: Topic = {
  id: 'appendix-biliary', name: 'Appendix, gallbladder and pancreas', short: 'Appendix', pillar: 'belly', hue: 60, icon: 'Flame',
  oneLiner: 'Three organs, one story: a small tube blocks, swells, then gets infected or digests itself. The hour and the drain decide.',
  bigIdeas: [
    'An appendix rarely bursts in the first 36 hours in adults. In a toddler it has usually burst by the time you see it.',
    'Scores sort children into groups. They never replace the picture in between, and they do not clear adults.',
    'Antibiotics without surgery are a real choice for adults without a stone in the appendix. About half have it out within 4 years.',
    'Colic ends within hours. Cholecystitis stays. Cholangitis makes the patient yellow, hot and septic.',
    'Infected bile under pressure needs a drain, not only a drug.',
    'In pancreatitis more fluid is not better: 1.5 mL/kg an hour, 10 mL/kg first only when dry.',
  ],
  tools: ['appendix-hours', 'append-score', 'ruq-scan', 'tokyo-grade'],
  facts: [
    F('Words to know', '- **Uncomplicated appendicitis**: inflamed, not burst, no abscess.\n- **Appendicolith**: a hard stool stone in the appendix.\n- **Biliary colic**: a stone blocks the gallbladder for a while.\n- **Cholecystitis**: it stays blocked and the wall inflames.\n- **Choledocholithiasis**: stone in the common bile duct.\n- **Cholangitis**: infected bile behind a blocked duct.\n- **Pancreatitis**: the pancreas inflamed by its own enzymes.', ['afpapp', 'tgchol', 'tgcyst', 'acgap']),
    F('Appendicitis by the hour and by age', 'The lumen blocks and the appendix swells: vague pain at the navel, no appetite, nausea. When the outer coat inflames, the pain moves to the right lower belly.\n- **Mostly adults (219 patients)**: burst in 2% or less before 36 hours, then about 5% for each further 12 hours. Age 65 or more: 4-fold.\n- **Under 3 years**: 82 to 92% have burst at diagnosis. Vomiting, fever and diarrhea lead, and pain is hard to report.\n- **3 to 5 years**: 43 to 72% burst among missed cases.', ['time', 'young', 'afpapp']),
    F('Signs that move the odds', 'In children: fever raises the odds 3.4-fold and its absence cuts them to a third; rebound 3.0-fold; neutrophils of 6,750 or less cut them to 0.06. In adults: right lower pain 7 to 8-fold, rigidity 3.8, pain that moved 3.2. No single sign settles it.', ['bundy', 'afpapp']),
    F('Pediatric appendicitis score (PAS)', 'Made for ages 4 to 15. Two points: right lower tenderness; pain with cough, tap or hop. One point: moved pain, no appetite, nausea or vomiting, temperature above 38°C (100.4°F), white cells above 10,000, neutrophils above 7,500. Total 10.\n- 0 to 2: 2.4% of all appendicitis cases sat here\n- 3 to 6: ultrasound\n- 7 to 10: call surgery, scan as they wish\nA second study used 4 or less and 8 or more (sensitivity 97.6%, specificity 95.1%).', ['pas', 'pasgold', 'pasbhatt'], { varies: true }),
    F('Alvarado score', 'Two points: right lower tenderness, white cells 10,000 or more. One point: moved pain, no appetite, nausea or vomiting, rebound, 37.3°C (99.1°F) or more, neutrophils 75% or more. Total 10. A score under 5 had 99% sensitivity in 42 studies, but 7 or more had only 81% specificity and overcalls in women. ACEP: too weak to skip imaging in adults.', ['ohle', 'afpapp', 'acepapp']),
    F('Ultrasound and CT', 'On ultrasound: a blind tube 6 mm or wider that will not compress. A normal appendix must be seen to its tip; "not seen" is undecided, so observe, repeat, or do MRI or CT. Child or pregnant: ultrasound first. Adult: CT with IV contrast. Oral or rectal contrast adds no accuracy.', ['acepapp', 'afpapp']),
    F('Antibiotics or surgery: adults', 'CODA (1,552 US adults): with antibiotics 29% had surgery by 90 days, 40% by 1 year, 49% by 3 to 4 years. With an appendicolith 41% by 90 days and complications 20.2 against 3.6 per 100. Without one, 3.7 against 3.5. In the Finnish trial 44.3% had surgery within 10 years. Poor candidates: stone, abscess, peritonitis, sepsis, pregnancy.', ['coda', 'coda2', 'appac'], { updated: '10-year data 2026' }),
    F('Antibiotics or surgery: children', 'In the 2025 trial (ages 5 to 16) treatment failed in 34% with antibiotics and 7% with surgery, so antibiotics missed the 20% margin. There were no deaths in either group. In a US study 67.1% still had their appendix at 1 year and lost fewer days (6.6 against 10.9). Share the numbers with the family. Surgery may wait up to 24 hours without more harm.', ['appy', 'mwpsc', 'wses25'], { updated: 'Updated 2025', varies: true }),
    F('Antibiotic doses, IV', '- **Ceftriaxone** adult 1 to 2 g every 12 to 24 h; child 50 to 75 mg/kg a day\n- plus **metronidazole** adult 500 mg every 8 to 12 h; child 30 to 40 mg/kg a day in 3 doses\n- or **piperacillin-tazobactam** adult 3.375 g every 6 h; child 200 to 300 mg/kg a day of piperacillin in 3 to 4 doses\nA child never gets more than the adult dose. Start once the diagnosis is made. Stop within 24 hours after surgery for an unruptured appendix.', ['idsa']),
    F('Gallbladder: colic or cholecystitis', 'Colic: steady pain that fades within hours, no fever, normal wall. Cholecystitis (Tokyo): one local sign (Murphy sign, or a tender or palpable right upper belly) plus one body sign (fever, raised CRP or white cells) is suspected; add imaging and it is definite. Murphy sign means the breath catches when you press under the right ribs. Its odds are only 2.8 (0.8 to 8.6). Fit patients have early laparoscopic surgery.', ['tgcyst', 'murphy', 'tg18c']),
    F('Right upper ultrasound in four looks', '- Stone: bright, with a shadow, rolls when the patient turns\n- Wall: up to 3 mm is normal\n- Fluid around the gallbladder\n- Duct: up to 6 mm is normal, plus 1 mm per decade past 60\nStones plus pain when the probe presses on the gallbladder: 92% predictive. Pooled sensitivity for cholecystitis is 81%, so a normal scan with a good story earns a HIDA scan (96%).', ['sono', 'ruqmeta']),
    F('Cholangitis: find it, grade it, drain it', '- **Inflammation**: above 38°C (100.4°F), shaking chills, or abnormal white cells or CRP\n- **Blocked bile**: bilirubin 2 mg/dL (34 micromol/L) or more, or liver enzymes above 1.5 times normal\n- **Picture**: wide duct, stone, stricture or stent\nFirst plus one other: suspected. All three: definite. The old triad of fever, jaundice and pain finds only 26%.\n- **Grade III**, any failing organ: resuscitate, drain as soon as stable enough\n- **Grade II**, two of white cells above 12,000 or below 4,000, 39°C (102.2°F), age 75, bilirubin 5 mg/dL, low albumin: drain early\n- **Grade I**: antibiotics; drain if no response', ['tgchol', 'tg18']),
    F('Pancreatitis', 'Two of three: typical pain, lipase or amylase above 3 times the upper limit, typical imaging. Early CT is only for doubt. Get an ultrasound for stones; triglycerides count above 1,000 mg/dL. Lactated Ringer’s at no more than 1.5 mL/kg an hour, with 10 mL/kg first only if dry. A 20 mL/kg bolus with 3 mL/kg an hour gave overload in 20.5% against 6.3%, with no gain. No preventive antibiotics. Feed by mouth within 24 to 48 hours.', ['acgap', 'waterfall'], { updated: 'Updated 2024' }),
  ],
  traps: [
    'Reading "appendix not seen" as a normal scan.',
    'Waiting for the full triad before calling it cholangitis.',
    'Offering antibiotics alone when CT shows a stone in the appendix, without telling the patient the risk.',
    'Following lipase day by day: its height does not grade the attack.',
    'Pouring 20 mL/kg into every pancreatitis.',
    'Calling a vomiting, feverish 2-year-old viral after a short look at the belly.',
  ],
};
const appyQ: Question[] = [
  Q('appendix-biliary', 1, 'A 10-year-old has pain that moved to the right lower belly (now tender), no appetite, one vomit, 37.6°C, and pain on hopping. White cells 11,800, neutrophils 7,100. PAS?', ['6', '7', '8', '9'], 2, 'Moved pain 1, no appetite 1, vomiting 1, tenderness 2, hop pain 2, white cells above 10,000 1: total 8. Temperature is not above 38°C and neutrophils are not above 7,500, so neither counts. At 8 the specificity was 95.1% in the Canadian study: call surgery.', ['pas', 'pasgold', 'pasbhatt']),
  Q('appendix-biliary', 2, 'Ultrasound in a 12-year-old with PAS 5: "appendix not visualized, no free fluid". What does it mean?', ['Appendicitis is ruled out: send the child home', 'Undecided: observe, repeat or image again', 'The score alone is enough for surgery', 'A plain film should settle it'], 1, 'ACEP calls a scan without a fully seen appendix equivocal. With a middle score the next step is a repeat exam and scan, or MRI or CT. Neither the score nor this scan is enough to send the child home or to the operating room.', ['acepapp', 'pasgold']),
  Q('appendix-biliary', 3, 'A 34-year-old man has CT-proven appendicitis with a 7 mm appendicolith, no abscess. He asks for antibiotics only. What is the fair answer?', ['Not an accepted treatment in the US', 'Same complication risk as surgery at 90 days', 'Better than surgery when there is a stone', 'Possible, but higher risk with a stone'], 3, 'With an appendicolith 41% had surgery within 90 days, and complications were 20.2 against 3.6 per 100. Without one the complication rates matched. Antibiotics are an accepted option, so tell him the numbers and advise surgery.', ['coda']),
  Q('appendix-biliary', 4, 'A 77-year-old woman has 39.2°C, chills, bilirubin 3.4 mg/dL, alkaline phosphatase 3 times normal and a 9 mm duct with a stone. Pressure 128/70, clear mind, normal kidneys and platelets. No belly pain. Tokyo grade?', ['Grade II, drain early', 'Not cholangitis without pain', 'Grade I, antibiotics only', 'Grade III, drain after rescue'], 0, 'She has inflammation, cholestasis and imaging: definite cholangitis, with no need for pain. Age 75 or more and 39°C or more are two grade II items. No organ is failing, so it is not grade III. Grade II gains most from early drainage.', ['tgchol', 'tg18']),
  Q('appendix-biliary', 5, 'A 45-year-old, 80 kg, has pancreatitis. Mouth moist, pulse 84, pressure 132/80, urine good. Which fluid order fits?', ['Ringer’s 1,600 mL now, then 240 mL/h', 'Saline 3 L over 3 hours', 'Ringer’s 120 mL/h, reassess', 'No IV fluid at all'], 2, 'With normal volume, the trial’s moderate arm gave no bolus and 1.5 mL/kg an hour: 120 mL an hour. The first choice is the aggressive arm (20 mL/kg, then 3 mL/kg/h), which caused fluid overload in 20.5% against 6.3% with no benefit.', ['waterfall', 'acgap']),
  Q('appendix-biliary', 6, 'A 41-year-old has had right upper pain for 14 hours, 38.3°C, white cells 14,000. Scan: stones, wall 5 mm, fluid at the wall, pain under the probe, duct 4 mm. Diagnosis?', ['Biliary colic', 'Cholangitis', 'Acute hepatitis', 'Acute cholecystitis', 'Duct stone'], 3, 'Local sign, body sign and imaging make definite cholecystitis. Colic would have eased within hours with a thin wall and no fever. A 4 mm duct with no jaundice speaks against a duct stone and cholangitis.', ['tgcyst', 'sono']),
  Q('appendix-biliary', 7, 'A 20-month-old has 2 days of vomiting, loose stools and 38.9°C. He cries when his belly is touched and lies still. Why does appendicitis stay on your list?', ['Under 3 years most have burst at diagnosis', 'Loose stool excludes a virus at this age', 'Toddlers can point exactly to where it hurts', 'White cells are always high'], 0, 'Under 3 years 82 to 92% have perforated by diagnosis, because vomiting, fever and diarrhea look like a virus and pain is hard to report. Loose stool does not exclude either diagnosis. A still child with a sore belly needs a scan and a surgeon.', ['young']),
];
const appyC = C('appendix-biliary', [
  ['Appendicolith', 'Hard stool stone in the appendix. Raises the risk of failure and complications with antibiotics alone.'],
  ['PAS: the two items worth 2 points', 'Right lower tenderness, and pain with cough, percussion or hopping.'],
  ['Alvarado: the two items worth 2 points', 'Right lower tenderness, and white cells of 10,000 or more.'],
  ['Positive appendix on ultrasound', 'Blind tube, 6 mm or wider, does not compress.'],
  ['CODA: surgery in the antibiotic group', '29% by 90 days, 40% by 1 year, 49% by 3 to 4 years.'],
  ['Upper limits: gallbladder wall, common duct', 'Wall 3 mm. Duct 6 mm, plus 1 mm per decade past 60.'],
  ['Cholangitis, Tokyo definite', 'Inflammation plus cholestasis plus imaging (one item of each).'],
  ['Sensitivity of fever, jaundice and pain for cholangitis', '26%. Specificity 96%.'],
  ['Pancreatitis: two of three', 'Typical pain; lipase or amylase above 3 times normal; typical imaging.'],
  ['Pancreatitis fluid', 'Lactated Ringer’s, at most 1.5 mL/kg an hour; 10 mL/kg first only if dry.'],
]);
const appyCases: CaseFile[] = [
  { id: 'case-appendix-biliary-1', topic: 'appendix-biliary', title: 'The third visit', setting: 'Pediatric ED. Amara, 2 years, 12 kg, dark brown skin. Seen twice this week for "a virus". Fever for 3 days.', src: ['ab-young', 'ab-idsa', 'ab-acepapp', 'ab-wses25'], takeaway: 'In a toddler, appendicitis looks like gastroenteritis until it has burst. The third visit is the alarm.',
    steps: [
      { prompt: 'She lies still on her father and moans when moved. Loose stools twice a day. What changes your thinking most?', data: data([['HR', '162', 'high'], ['Temp', '39.1°C', 'high'], ['Capillary refill', '3 s', 'high'], ['Palms and gums', 'pale, dry']]), choices: [
        { text: 'She will not move: a sore lining', correct: true, feedback: 'Right. A child with a virus wriggles. One who lies still guards an inflamed belly.' },
        { text: 'The loose stools prove a bowel infection', feedback: 'Pus next to the bowel causes loose stools too. In toddlers diarrhea is common in appendicitis.' },
        { text: 'The fever height points to the flu', feedback: 'The number does not tell a virus from pus.' },
      ] },
      { prompt: 'The belly is full and tender on both sides. First orders for 12 kg?', choices: [
        { text: 'Fluid 10 mL/kg, analgesia, call surgery', correct: true, feedback: 'Right. 120 mL, look again, repeat if needed. Pain relief and the surgeon do not wait for the scan.' },
        { text: 'A trial of oral fluids first, then decide', feedback: 'She is in early shock with a surgical belly. Nothing by mouth.' },
        { text: 'CT before a line is placed', feedback: 'Treat the shock first, and ultrasound comes before CT in a small child.' },
      ] },
      { prompt: 'Ultrasound: a 9 mm tube with a broken wall and a pocket of thick fluid. Antibiotics?', choices: [
        { text: 'Ceftriaxone plus metronidazole now', correct: true, feedback: 'Right. Ceftriaxone 50 to 75 mg/kg a day is 600 to 900 mg; metronidazole 30 to 40 mg/kg a day is 120 to 160 mg every 8 hours. Piperacillin-tazobactam alone also covers it.' },
        { text: 'Oral amoxicillin and a review tomorrow', feedback: 'Amoxicillin misses most gut bacteria, and she has an abscess.' },
        { text: 'None until the pus is cultured', feedback: 'Cultures from surgery help later. Treatment for burst appendicitis starts at once.' },
      ] },
      { prompt: 'Her father asks why nobody saw it. What is a true and kind answer?', choices: [
        { text: 'It hides well at this age, and it is treatable', correct: true, feedback: 'Right. Under 3 years most children have a burst appendix at diagnosis. Say what happens next: surgery or a drain, then a short antibiotic course.' },
        { text: 'It must have started only today', feedback: 'Not true: an abscess takes days. Do not repair trust with a wrong fact.' },
        { text: 'Someone from the hospital will write to him about it', feedback: 'He needs an answer now, from the person at the bedside.' },
      ] },
    ] },
  { id: 'case-appendix-biliary-2', topic: 'appendix-biliary', title: 'Yellow and confused', setting: 'General ED. Mr. Lindqvist, 72, light skin, itching for a week, shivering since noon.', src: ['ab-tgchol', 'ab-tg18', 'ab-idsa', 'ab-sono'], takeaway: 'Fever plus cholestasis is cholangitis until shown otherwise. One failing organ makes it grade III, and the drain is the cure.',
    steps: [
      { prompt: 'He has no belly pain. Does that remove cholangitis?', data: data([['Temp', '39.4°C', 'high'], ['BP', '86/48', 'low'], ['HR', '122', 'high'], ['Mind', 'confused', 'low'], ['Bilirubin', '6.1 mg/dL', 'high']]), choices: [
        { text: 'No: pain is not among the Tokyo criteria', correct: true, feedback: 'Right. Inflammation and cholestasis are enough to suspect it. The full triad is present in only 26%.' },
        { text: 'Yes: the triad needs right upper pain', feedback: 'The triad is specific but misses three of four patients.' },
        { text: 'Yes: jaundice with itching means a reaction to a drug', feedback: 'Fever, shock and jaundice together are infected bile first.' },
      ] },
      { prompt: 'What do you give in the first half hour?', choices: [
        { text: 'Cultures, piperacillin-tazobactam, fluid', correct: true, feedback: 'Right. Adult dose 3.375 g every 6 hours. Then norepinephrine if the pressure stays low.' },
        { text: 'Vancomycin alone', feedback: 'It does not cover the gut bacteria that live in blocked bile.' },
        { text: 'Nothing until the MRI of the ducts is done', feedback: 'He is in shock. Treatment starts before the diagnosis is complete.' },
      ] },
      { prompt: 'Bedside scan: common duct 13 mm with a bright stone and shadow. Normal for 72?', choices: [
        { text: 'No: about 7 mm would be the limit', correct: true, feedback: 'Right. 6 mm plus about 1 mm per decade past 60. This duct is blocked.' },
        { text: 'Yes: ducts widen with age', feedback: 'They do, but only by about 1 mm per decade.' },
        { text: 'Only the gallbladder wall matters', feedback: 'The wall is about cholecystitis. The duct is where this infection sits.' },
      ] },
      { prompt: 'After 2 L of fluid he needs norepinephrine 0.08 mcg/kg/min. INR 1.7, platelets 92,000. Grade and plan?', choices: [
        { text: 'Grade III: drain as soon as he is stable enough', correct: true, feedback: 'Right. Any norepinephrine, confusion, INR above 1.5 and platelets under 100,000 each make grade III. Call the endoscopist now; a drain through the liver is the back-up.' },
        { text: 'Grade II: antibiotics tonight, drain in the next few days', feedback: 'Any failing organ is grade III, and he has four.' },
        { text: 'Grade I: antibiotics, see if he responds', feedback: 'Antibiotics cannot reach bile that does not flow.' },
        { text: 'Remove the gallbladder tonight', feedback: 'The blocked duct is the problem. Surgery in shock adds harm.' },
      ] },
    ] },
];
/* ═════════════ 3. gi-bleeding ═════════════ */
const gib: Topic = {
  id: 'gi-bleeding', name: 'Vomiting blood, passing blood', short: 'GI bleeding', pillar: 'belly', hue: 0, icon: 'Droplets',
  oneLiner: 'Decide how much is lost, where it comes from, and who can go home. The first hemoglobin lies.',
  bigIdeas: [
    'Pulse, pressure and skin tell the loss today. Hemoglobin tells it tomorrow.',
    'Transfuse at 7 g/dL. More blood in a patient who is not in shock means more bleeding and more deaths.',
    'Glasgow-Blatchford 0 or 1 goes home. Everyone else with an upper bleed gets a scope within 24 hours.',
    'In cirrhosis, start octreotide and ceftriaxone before the scope. Both begin on suspicion.',
    'Tranexamic acid does not help gut bleeding and adds clots.',
    'In children the age gives the cause: swallowed blood, milk, fissure, intussusception, Meckel, polyp.',
  ],
  tools: ['bleed-run', 'gbs-lab', 'child-blood'],
  facts: [
    F('Words to know', '- **Upper bleed**: above the ligament of Treitz, where the duodenum ends.\n- **Lower bleed**: beyond it, mostly colon.\n- **Hematemesis**: vomiting blood, red or like coffee grounds.\n- **Melena**: black, sticky, foul stool.\n- **Hematochezia**: red or maroon blood from the rectum.\n- **Varices**: swollen veins of portal hypertension.', ['srygley', 'oakland']),
    F('Upper or lower', 'Melena seen on exam multiplies the odds of an upper source by 25, a BUN-to-creatinine ratio above 30 by 7.5 (blood is digested into urea), and clots in the stool cut them to 0.05. Red blood from the rectum with shock may be a fast upper bleed. Iron and bismuth blacken the stool and beets redden it, so test when the story does not fit.', ['srygley']),
    F('Why hemoglobin lags', 'Whole blood is lost, so the concentration stays the same at first. It falls over hours as fluid moves in from the tissues, and faster with every liter you give. Judge the loss by pulse, pressure, skin and mind, and repeat the count.', ['srygley', 'villa']),
    F('The first ten minutes', '- Two wide lines, oxygen if low, monitor\n- Type and crossmatch, blood count, INR, urea, creatinine, liver tests, lactate\n- Shock: blood early, massive transfusion plan ([[bleeding]])\n- Vomiting blood with a drowsy patient: the airway is at risk, see Intubation\n- Stop the anticoagulant. Ask about liver disease, aortic graft, NSAIDs', ['varix', 'villa']),
    F('Transfuse at 7', 'In 921 patients with severe upper bleeding, waiting until hemoglobin was under 7 g/dL (70 g/L) gave 95% survival at 6 weeks against 91% with a limit of 9 (hazard ratio 0.55, 95% CI 0.33 to 0.92) and less rebleeding (10 against 16%). Use 8 with heart disease. The limit is not for patients bleeding out: they get blood by their circulation.', ['villa', 'acgu', 'lgib']),
    F('Glasgow-Blatchford score', 'BUN, hemoglobin, systolic pressure, pulse, melena, fainting, liver disease, heart failure: 0 to 23. For adults with an upper bleed. A score of 0 or 1 covered 19% of 3,012 patients: 1.4% of them needed treatment by scope and 0.4% died. Sensitivity for needing care was 98.6%. They go home with a clinic scope. A high score does not name the source.', ['stanley', 'gbs', 'acgu']),
    F('Acid blocker yes, tranexamic acid no', '**Acid blocker**: no recommendation for or against before the scope (ACG 2021). After treatment of an ulcer: 80 mg IV, then 8 mg an hour for 72 hours, which cut rebleeding from 10.3 to 5.9%. Doses given 2 to 4 times a day also work.\n**Tranexamic acid**: in 12,009 patients deaths from bleeding were 4% with and without it (risk ratio 0.99, 95% CI 0.82 to 1.18), and vein clots rose (1.85, 1.15 to 2.98). Trauma is a different disease: see [[bleeding]].', ['acgu', 'ulcer', 'haltit'], { varies: true }),
    F('Suspected varices', '- **Octreotide** 50 mcg IV, then 50 mcg an hour for 2 to 5 days; repeat the first dose within the hour if bleeding goes on\n- **Ceftriaxone** 1 g IV every 24 hours, up to 7 days\n- Scope within 12 hours\n- Hemoglobin 7 to 9, no plasma to "fix" the INR, no tranexamic acid\n- High-risk liver disease: shunt (TIPS) within 72 hours\nA balloon in the esophagus is only a bridge when bleeding cannot be stopped.', ['varix'], { updated: 'Updated 2024' }),
    F('When to scope', 'Within 24 hours for upper bleeds, 12 for varices. In 516 patients scoring 12 or more, scoping within 6 hours gave no benefit over 6 to 24 hours (30-day deaths 8.9 against 6.6%). Resuscitate first. Erythromycin 250 mg IV over 20 to 30 minutes, at least 20 minutes before, empties the stomach.', ['lau', 'acgu', 'varix']),
    F('Lower bleeding', 'Unstable with red blood: CT angiography (sensitivity about 90%), then embolization within 90 minutes if positive. Stable: colonoscopy, which need not be in the first 24 hours. Oakland score of 8 or less: 97% sensitive for trouble (4.9% still had an event), so many can go home.', ['lgib', 'oakland']),
    F('Drugs that thin the blood', 'Only for life-threatening bleeding:\n- **Warfarin**: 4-factor concentrate 25 to 50 units/kg by INR, plus vitamin K 5 to 10 mg slowly IV\n- **Apixaban, rivaroxaban**: 4-factor concentrate 2,000 units\n- **Dabigatran**: idarucizumab 5 g\nAndexanet left the US market in December 2025 and its license was revoked. For minor bleeds, hold the next dose and call the prescriber.', ['acc', 'andexxa'], { updated: 'Andexanet gone 2025' }),
    F('Children by age', '- **Newborn, well**: swallowed maternal blood (Apt test tells it apart). Unwell: midgut volvulus, vitamin K deficiency\n- **Infant**: milk protein colitis, fissure, intussusception\n- **Toddler**: fissure, Meckel diverticulum (painless, brick red, can be large), polyp\n- **School age and teens**: infection, polyp, bowel inflammation, ulcer, varices\nThe Meckel scan finds 80% (95% CI 73 to 86): a negative one does not end the search.', ['ugichild', 'meckel', 'child']),
    F('Child doses', '- Red cells when hemoglobin is under 7 g/dL, or by circulation in shock\n- Fluid 10 mL/kg at a time; no more than 20 mL/kg of saline in a variceal bleed\n- Octreotide 1 mcg/kg over 5 minutes (max 50 mcg), then 1 to 3 mcg/kg an hour (max 50 mcg an hour), with glucose checks\n- Omeprazole IV from 1 month: 0.5 mg/kg once daily (max 20 mg to start)\nThese come from hospital guidelines, not trials; another hospital aims for a hemoglobin of 9.', ['nhschild', 'rch'], { varies: true }),
  ],
  traps: [
    'Trusting a first hemoglobin of 13.',
    'Giving plasma for a high INR in cirrhosis: it adds volume and portal pressure.',
    'Waiting for the scope to prove varices before octreotide and ceftriaxone.',
    'Sending red rectal bleeding with shock to colonoscopy first.',
    'Calling painless red bleeding in a toddler a fissure without finding one.',
    'Ordering andexanet: it is no longer sold in the US.',
  ],
};
const gibQ: Question[] = [
  Q('gi-bleeding', 1, 'A 44-year-old man vomited red blood 30 minutes ago. Pulse 128, pressure 88/50, cold hands, hemoglobin 13.1 g/dL. What does the hemoglobin tell you?', ['Only a little blood has been lost', 'He does not need blood yet', 'The blood was swallowed', 'Nothing yet about the loss'], 3, 'He lost whole blood, so the concentration has not changed yet. The pulse, pressure and skin show a large loss, and he needs blood by his circulation. The limit of 7 g/dL is for patients who are not in shock.', ['srygley', 'villa']),
  Q('gi-bleeding', 2, 'A 31-year-old woman had one vomit streaked with blood after a night of retching. BUN 12 mg/dL, hemoglobin 13.4, pressure 122/76, pulse 82, no melena, no fainting. Plan?', ['Home, clinic follow-up', 'Admit for a scope today', 'Proton pump infusion', 'Octreotide infusion', 'CT angiography'], 0, 'Her Glasgow-Blatchford score is 0. Scores of 0 or 1 had a sensitivity of 98.6% for catching those who need hospital care, and ACG advises outpatient care. Infusions and a same-day scope add cost without benefit.', ['stanley', 'acgu', 'gbs']),
  Q('gi-bleeding', 3, 'A 52-year-old with cirrhosis vomits blood. Pressure 104/60, hemoglobin 8.1, INR 1.8. Which order set is right?', ['Plasma, tranexamic acid, then scope at once', 'Red cells to a hemoglobin of 10, then scope', 'Octreotide, ceftriaxone, scope in 12 h', 'Pantoprazole alone until the scope'], 2, 'Suspected varices get octreotide and ceftriaxone before the scope, and the scope within 12 hours. Plasma raises volume and portal pressure without fixing the bleeding. Hemoglobin of 8.1 needs no blood now, and overtransfusion raises rebleeding.', ['varix', 'villa']),
  Q('gi-bleeding', 4, 'A 70-year-old passes maroon blood and clots, pressure 84/50 after 1 L of fluid and 2 units of red cells. Which test next?', ['Colonoscopy after full prep', 'CT angiography', 'Tagged red cell scan', 'Plain film'], 1, 'Unstable red rectal bleeding goes to CT angiography, about 90% sensitive while bleeding is brisk, and to embolization within 90 minutes if it is positive. Prep and colonoscopy take hours he does not have. Keep a fast upper bleed in mind and scope from above if the CT is negative.', ['lgib']),
  Q('gi-bleeding', 5, 'A 2-year-old boy, happy and pink an hour ago, fills a diaper with brick-red blood. Belly soft, no pain, no fissure. Pulse 158, hemoglobin 7.9. Most likely?', ['Anal fissure', 'Meckel diverticulum', 'Intussusception', 'Milk protein colitis', 'Hemolytic uremic syndrome'], 1, 'Large, painless, dark red bleeding in a toddler is a Meckel diverticulum until shown otherwise: stomach lining in it makes acid and ulcers. Fissures streak the stool. Intussusception hurts in waves. Milk colitis is a disease of infants with small flecks.', ['meckel', 'child']),
  Q('gi-bleeding', 6, 'A breastfed 2-day-old vomits red blood once. She is pink, feeds well, and got vitamin K. The mother has cracked nipples. Best first test?', ['Upper endoscopy', 'Clotting panel and plasma', 'Upper GI contrast study', 'Apt test on the blood'], 3, 'A well newborn with blood in the vomit has most often swallowed maternal blood. The Apt test tells adult from fetal hemoglobin and can end the workup. An ill baby, or green vomit, would need the contrast study and a surgeon.', ['ugichild']),
  Q('gi-bleeding', 7, 'A 68-year-old on apixaban (5 hours ago) has a torrential ulcer bleed, Florida, December 2026. Which reversal can you give?', ['Andexanet alfa, low dose', 'Vitamin K 10 mg IV', '4-factor concentrate', 'Protamine', 'Tranexamic acid 1 g'], 2, 'Four-factor concentrate 2,000 units is the reasonable option for factor Xa inhibitors in life-threatening bleeding. Andexanet was withdrawn from the US in December 2025. Vitamin K works only on warfarin, protamine on heparin, and tranexamic acid failed in 12,009 patients.', ['acc', 'andexxa', 'haltit']),
];
const gibC = C('gi-bleeding', [
  ['Border between upper and lower bleeding', 'The ligament of Treitz, at the end of the duodenum.'],
  ['Melena', 'Black, sticky, foul stool from digested blood. Odds of an upper source times 25 when seen on exam.'],
  ['BUN-to-creatinine ratio above 30', 'Points to an upper bleed: likelihood ratio 7.5.'],
  ['Red cell limit in stable GI bleeding', '7 g/dL, or 8 with heart disease.'],
  ['Glasgow-Blatchford score that goes home', '0 or 1.'],
  ['Octreotide, adult', '50 mcg IV, then 50 mcg an hour for 2 to 5 days.'],
  ['Octreotide, child', '1 mcg/kg over 5 min (max 50), then 1 to 3 mcg/kg an hour (max 50 an hour).'],
  ['Antibiotic in a variceal bleed', 'Ceftriaxone 1 g IV every 24 hours, up to 7 days.'],
  ['Oakland score low risk', '8 or less, for lower bleeding.'],
  ['Apt test', 'Tells maternal (adult) blood from the newborn’s own blood.'],
]);
const gibCases: CaseFile[] = [
  { id: 'case-gi-bleeding-1', topic: 'gi-bleeding', title: 'Two buckets', setting: 'Level II ED, 2 am. Mr. Herrera, 49, 80 kg, medium brown skin, yellow eyes, swollen belly. He vomited blood at home and again on arrival.', src: ['ab-varix', 'ab-villa', 'ab-haltit', 'ab-acgu'], takeaway: 'Octreotide and ceftriaxone on suspicion, blood to 7 and not much more, scope within 12 hours.',
    steps: [
      { prompt: 'He is talking, then retches red blood. First move?', data: data([['HR', '126', 'high'], ['BP', '84/46', 'low'], ['Hemoglobin', '9.8 g/dL', 'low'], ['Hands', 'cold, gray at the nail beds', 'low']]), choices: [
        { text: 'Two wide lines, blood now, call the scope team', correct: true, feedback: 'Right. He is in shock, so give blood by the circulation. The hemoglobin of 9.8 has not caught up.' },
        { text: 'Wait: 9.8 is well above the limit for giving blood', feedback: 'The limit of 7 is for patients who are not in shock.' },
        { text: '3 L of saline, then look again', feedback: 'It dilutes the clotting factors and raises the portal pressure.' },
      ] },
      { prompt: 'Which drugs start now, before any scope?', choices: [
        { text: 'Octreotide 50 mcg, then 50 mcg/h, and ceftriaxone 1 g', correct: true, feedback: 'Right. One lowers the flow to the veins; the other prevents infection and early rebleeding.' },
        { text: 'Tranexamic acid 1 g and vitamin K', feedback: 'Tranexamic acid did not lower deaths and added clots. The liver guidance advises against it.' },
        { text: 'Pantoprazole 80 mg and nothing else until the scope is done', feedback: 'It treats ulcers. He has every sign of portal hypertension.' },
      ] },
      { prompt: 'After 2 units: 104/62, pulse 98, hemoglobin 8.2, INR 1.9. The resident orders 4 units of plasma and 2 more of red cells.', choices: [
        { text: 'Cancel both and recheck in 1 to 2 hours', correct: true, feedback: 'Right. He is out of shock with hemoglobin in the 7 to 9 range. In the trial, extra blood raised portal pressure and rebleeding.' },
        { text: 'Give the plasma, hold the red cells', feedback: 'INR in cirrhosis does not measure bleeding risk. Plasma is a volume load.' },
        { text: 'Give both now, to have a reserve for the scope', feedback: 'Survival was 95% with the 7 limit and 91% with 9.' },
      ] },
      { prompt: 'He grows drowsy and vomits again. The endoscopist is 40 minutes away.', choices: [
        { text: 'Protect the airway first, then scope', correct: true, feedback: 'Right. Altered mind plus blood in the throat is the reason to secure it before the scope (see Intubation). Erythromycin 250 mg clears the stomach.' },
        { text: 'Scope awake as soon as the team arrives', feedback: 'He would breathe blood into his lungs.' },
        { text: 'Lie him flat and suction the mouth', feedback: 'Flat on the back is the worst position for a vomiting, drowsy patient.' },
      ] },
      { prompt: 'Banding stops the bleed. He is Child-Pugh C, 11 points. What should you raise with the team?', choices: [
        { text: 'A shunt (TIPS) within 72 hours', correct: true, feedback: 'Right. Child-Pugh C with 10 to 13 points, or B with active bleeding, is the group to consider for an early shunt.' },
        { text: 'Home tomorrow on a beta blocker', feedback: 'Octreotide and ceftriaxone go on for days, and early rebleeding is the danger.' },
        { text: 'A second scope every day', feedback: 'Repeat scoping is for rebleeding, not a schedule.' },
      ] },
    ] },
  { id: 'case-gi-bleeding-2', topic: 'gi-bleeding', title: 'The red diaper', setting: 'Pediatric ED. Theo, 20 months, 11 kg, light skin. Two diapers of dark red blood since lunch.', src: ['ab-meckel', 'ab-child', 'ab-rch', 'ab-ugichild'], takeaway: 'Painless and plenty in a toddler means Meckel. A negative scan does not close the case.',
    steps: [
      { prompt: 'He plays with a car but is pale at the lips. What do you ask and look for first?', data: data([['HR', '164', 'high'], ['BP', '88/50'], ['Hemoglobin', '8.4 g/dL', 'low'], ['Belly', 'soft, no pain']]), choices: [
        { text: 'Waves of pain, green vomit, a fissure', correct: true, feedback: 'Right. Pain points to intussusception, green vomit to a twist, and a fissure explains only streaks. He has none of them.' },
        { text: 'A list of what he ate this week', feedback: 'Red food does not drop the hemoglobin to 8.4.' },
        { text: 'Family history of colon cancer', feedback: 'Later perhaps. It does not guide the first hour.' },
      ] },
      { prompt: 'Pulse still 164. Treatment for 11 kg?', choices: [
        { text: 'Line, crossmatch, 10 mL/kg, then blood if unsettled', correct: true, feedback: 'Right. 110 mL first. If the pulse stays high or he passes more, give red cells whatever the count says.' },
        { text: 'Nothing: the pressure is normal', feedback: 'Pressure is the last to fall in a child. Pulse 164 with pale lips is a warning.' },
        { text: '40 mL/kg of saline at once, and check the count tomorrow', feedback: 'Too much clear fluid. It dilutes the blood that is left.' },
      ] },
      { prompt: 'Which test looks for the cause?', choices: [
        { text: 'Technetium scan for stomach lining', correct: true, feedback: 'Right. Pertechnetate collects in stomach lining, which bleeding Meckel diverticula contain. Sensitivity 80%, specificity 95%.' },
        { text: 'Barium enema', feedback: 'It hides later pictures and rarely shows a Meckel.' },
        { text: 'Colonoscopy tonight without bowel prep', feedback: 'The source is usually in the far small bowel, beyond its reach.' },
      ] },
      { prompt: 'The scan is negative. He passes a third red stool and hemoglobin is 6.8.', choices: [
        { text: 'Transfuse and ask surgery to look inside', correct: true, feedback: 'Right. One in five is missed by the scan. A bleeding toddler with a negative scan still gets a laparoscopy.' },
        { text: 'Meckel is excluded: treat it as a gut infection', feedback: 'A sensitivity of 80% cannot exclude it, and a virus does not take 1.6 g/dL.' },
        { text: 'Repeat the scan next week', feedback: 'He is losing blood now.' },
      ] },
    ] },
];
/* ═════════════ 4. bowel-vessels ═════════════ */
const bow: Topic = {
  id: 'bowel-vessels', name: 'Blocked, twisted, starved or burst', short: 'Bowel', pillar: 'belly', hue: 15, icon: 'GitBranch',
  oneLiner: 'Four ways the gut and its vessels kill. Each has a clock, and each is missed by waiting for a blood test.',
  bigIdeas: [
    'Obstruction is a question with two parts: where, and is the blood supply cut off?',
    'A closed loop has no exit at either end. It strangles in hours.',
    'Pain far worse than the exam is dead bowel until a CT angiogram says no.',
    'A normal lactate does not clear the gut, and a bad kidney does not cancel the contrast.',
    'Any older adult with belly, back or flank pain or a faint gets a probe on the aorta.',
    'Free air means the surgeon now. No free air on a film means nothing.',
  ],
  tools: ['bowel-block', 'gut-ischemia', 'aaa-probe'],
  facts: [
    F('Words to know', '- **Obstruction**: a mechanical block. **Ileus**: the bowel stops moving with no block.\n- **Closed loop**: blocked at two points.\n- **Strangulation**: blood supply cut off.\n- **Volvulus**: bowel twisted on its stalk.\n- **Incarcerated hernia**: cannot be pushed back. **Strangulated**: its blood supply is cut off too.\n- **Aneurysm of the aorta**: 3 cm or wider, outer wall to outer wall.', ['sbo', 'hernia', 'svs', 'rubano']),
    F('Small bowel obstruction', 'Adhesions from old surgery cause about 60%; hernias and tumors come next. Cramps, vomiting and a swollen belly; the higher the block, the earlier the vomiting. The bowel fills with fluid that is lost to the circulation, so patients are dry before they look it. No old scar? Look for a hernia, then a tumor.', ['sbo']),
    F('Is it blocked, and is it strangled?', '- **Plain film**: finds about 70%\n- **Bedside ultrasound**: a positive scan raises the odds 9.6-fold, a negative one cuts them to 0.04. Look for loops over 2.5 cm with contents moving to and fro.\n- **CT with IV contrast**: where, why, and about 90% accurate for strangulation\nStrangulation gives constant pain, fever, a fast pulse and rising lactate, but skilled hands find only 48% of it. Closed loop, free fluid, swollen mesentery or a wall without contrast: surgery now.', ['sbo', 'sbous', 'films']),
    F('Treatment without a knife', 'For adhesions with no danger sign: nothing by mouth, a stomach tube if vomiting or swollen, IV fluid and salts, pain relief. It works in 70 to 90%. Water-soluble contrast that reaches the colon within 24 hours predicts success; if it has not, expect surgery. Up to 72 hours is accepted as safe.', ['sbo']),
    F('Large bowel obstruction and volvulus', 'Cancer causes over 60%, then diverticulitis and volvulus. If the valve to the small bowel holds, the colon is a closed loop: a cecum above 9 cm is wide, above 12 cm feared.\n- **Sigmoid twist** (60 to 75%): older, constipated, often in a care home. No peritonitis: untwist by scope (works in 60 to 95%), then resect in the same stay, since 43 to 75% come back.\n- **Cecal twist** (25 to 40%): surgery.\nPlain films missed 49% of sigmoid and 85% of cecal twists, so do CT. Newborns twist the midgut: [[child-vomiting]].', ['films', 'volvulus']),
    F('Hernias', 'Feel groins, navel and scars in every vomiting patient. A hard, tender, hot or discolored lump (darker or purple on dark skin, red on light skin), fever or a lactate of 2 mmol/L or more suggests strangulation: operate at once and do not push it back. Delay beyond 24 hours was linked to more deaths.', ['hernia']),
    F('Starved bowel: four kinds', '- **Embolus** (about 50%): sudden, half have atrial fibrillation\n- **Thrombosis** (15 to 25%): old arteries, months of pain after meals and weight loss\n- **Vein clot** (5 to 15%): slower, over days; clotting tendency, estrogen, pancreatitis\n- **Low flow** (about 20%): shock, vasopressors, dialysis', ['ami']),
    F('Lactate and D-dimer', 'Lactate was raised in 86% of proven cases (95% CI 73 to 94), so about 1 in 7 is normal, with a specificity of 44%. It rises once bowel is dying. D-dimer is 96% sensitive and 40% specific. CT angiography: 94% and 95%. Go straight to it, also with kidney injury: each 6 hours of delay doubled mortality.', ['amidx', 'ami']),
    F('First hour of a starved bowel', '- Fluid, oxygen, nothing by mouth\n- Heparin by infusion unless there is bleeding\n- Broad antibiotics at once\n- Vascular and general surgeon together: open the vessel, remove dead bowel\n- Vasopressors sparingly, since they tighten gut arteries\nLow-flow type: treat the shock first; a drug through the artery can help.', ['ami']),
    F('Aneurysm by width', '- 3.0 to 3.9 cm: scan every 3 years\n- 4.0 to 4.9 cm: every 12 months\n- 5.0 to 5.4 cm: every 6 months; offer repair to women\n- 5.5 cm or more: repair if fit\nYearly rupture in men unfit for repair: 9% at 5.5 to 5.9 cm, 10% at 6.0 to 6.9, 33% at 7 or more. Newer pooled rates are lower. One scan is advised at 65 to 75 for people who ever smoked.', ['svs'], { varies: true }),
    F('Ruptured aneurysm', 'Pain, low pressure and a pulsing lump together are missing in half. Bedside ultrasound finds the aneurysm in 99%, but it does not show the leak, which is behind the gut. Aneurysm plus shock: straight to the vascular team, repair within 90 minutes of the door. Do not chase a normal pressure in a patient who is awake; no trial has fixed a number. Confirmed rupture still killed 36 to 41% within 30 days.', ['rubano', 'svs', 'nice', 'improve'], { varies: true }),
    F('Burst ulcer', 'Sudden, severe, then a rigid belly, though a third have no peritonitis. An upright chest film shows free air in only 30 to 85%; CT misses up to 12%. Antibiotics, acid blocker, stomach tube, surgery as early as possible: each hour of delay lowered survival by 2.4%, and 23.5% die within 30 days.', ['ulcer']),
    F('Diverticulitis', 'Left lower pain, fever, raised white cells: CT confirms and grades it. A mild, uncomplicated case in a person with normal immunity can go home without antibiotics. Give them with a weak immune system, sepsis, an abscess or a perforation. Colon check later if not done recently.', ['divert'], { varies: true }),
  ],
  traps: [
    'Flank pain and a faint at 70 called a kidney stone.',
    'Waiting for lactate or creatinine before the CT angiogram.',
    'Ruling out a strangled loop because the belly is soft.',
    'Missing a femoral hernia because nobody looked under the waistband.',
    'Filling a ruptured aneurysm to 120 systolic.',
    'Opioid after opioid for pain that does not fit, without asking why.',
  ],
};
const bowQ: Question[] = [
  Q('bowel-vessels', 1, 'A 74-year-old with atrial fibrillation off anticoagulants has sudden, terrible belly pain and one loose stool. Belly soft. Lactate 1.6 mmol/L, creatinine 2.1 mg/dL. What next?', ['Repeat lactate in 3 hours', 'CT angiography now', 'Fluids, then CT without contrast', 'Stool culture and watch'], 1, 'Severe pain with a soft belly and atrial fibrillation is an embolus to the gut until CT angiography says no. A normal lactate does not exclude it (sensitivity 86%), and the guideline says to scan despite kidney injury, because each 6 hours of delay doubles mortality.', ['ami', 'amidx']),
  Q('bowel-vessels', 2, 'A 66-year-old with two old laparotomies vomits, with cramps. CT: small bowel 4.2 cm, one transition point, no free fluid, normal wall. Pulse 88, lactate 1.1. Best plan?', ['Laparotomy tonight in every such case', 'Discharge on laxatives', 'Colonoscopy', 'Tube, fluids, contrast challenge'], 3, 'Simple adhesive obstruction without a closed loop, ischemia or peritonitis settles without surgery in 70 to 90%. Contrast in the colon within 24 hours predicts success. Laxatives against a block add cramps and pressure.', ['sbo']),
  Q('bowel-vessels', 3, 'Same story, but the CT shows a C-shaped loop with two transition points side by side, hazy mesentery and free fluid. She is comfortable after morphine. What now?', ['Operating room now', 'Tube and 72 hours', 'Repeat CT in the morning', 'Contrast challenge first'], 0, 'Two transition points make a closed loop, and hazy mesentery with free fluid shows that the blood flow is failing. That needs surgery without delay. Comfort after an opioid says nothing: exam finds only 48% of strangulation.', ['sbo']),
  Q('bowel-vessels', 4, 'A 71-year-old smoker has left flank pain and fainted at home. Pressure 92/58, awake. Bedside scan: aorta 7.4 cm, no free fluid. What does the missing fluid mean?', ['No rupture: scan for a stone', 'It leaks, but slowly', 'Nothing: leaks hide behind the gut', 'The aneurysm is an old finding', 'The scan must be repeated in an hour'], 2, 'Most ruptures bleed behind the peritoneum, where ultrasound cannot see. An aneurysm with shock is a rupture: call vascular, open a line, prepare blood. A stone workup is the classic fatal detour.', ['rubano', 'svs']),
  Q('bowel-vessels', 5, 'The same man is awake, says his name, and has a radial pulse at 92/58. What about fluid?', ['2 L of saline to reach a systolic of 120', 'Hold fluid, keep blood ready', 'Vasopressor to reach a systolic of 140', 'Diuretic for the aorta'], 1, 'Hypotensive hemostasis is advised for a conscious patient: raising the pressure can blow off the clot. The exact number is unproven, so go by mind and pulse. If he fades, give blood, not liters of saline.', ['svs', 'nice']),
  Q('bowel-vessels', 6, 'An 83-year-old from a care home has a huge, drum-tight belly and no stool for 3 days. CT: sigmoid volvulus, wall takes up contrast. No peritonitis. First treatment?', ['Untwist by scope, then resect this stay', 'Enemas and a tube until the bowel opens', 'Immediate removal of the whole colon', 'Untwist by scope and send home the same day'], 0, 'Without ischemia, a scope untwists 60 to 95%. Because 43 to 75% twist again, resection is advised in the same admission. Immediate surgery is for dead bowel, perforation or failed scope; going home invites the next twist.', ['volvulus']),
  Q('bowel-vessels', 7, 'A 38-year-old has CT-proven, mild sigmoid diverticulitis with no abscess. No fever, drinks well, healthy immune system. What is accepted care?', ['Admission for IV antibiotics', 'Surgery within 24 hours', 'Home, antibiotics optional', 'Emergency colonoscopy to grade it'], 2, 'AGA advises selective rather than routine antibiotics in mild uncomplicated diverticulitis with a normal immune system. A weak immune system, sepsis or an abscess would change that. A scope in the acute phase risks perforation.', ['divert']),
];
const bowC = C('bowel-vessels', [
  ['Closed-loop obstruction', 'Bowel blocked at two points. Pressure rises, blood flow stops, no trial of a tube.'],
  ['Strangulated hernia', 'A stuck hernia whose blood supply is cut off. Operate at once.'],
  ['Exam sensitivity for strangulation', '48%, even in experienced hands. CT about 90% accurate.'],
  ['Contrast challenge in adhesive obstruction', 'Contrast in the colon by 24 hours predicts that surgery is not needed.'],
  ['Most common cause: small versus large bowel', 'Small: adhesions. Large: cancer.'],
  ['Pain out of proportion', 'Severe pain with a nearly normal exam: acute mesenteric ischemia until CT angiography says no.'],
  ['Lactate in mesenteric ischemia', 'Sensitivity 86%, specificity 44%. Normal does not exclude it.'],
  ['Abdominal aortic aneurysm', 'Aorta 3 cm or wider, outer wall to outer wall.'],
  ['Repair limit for an aneurysm', '5.5 cm; consider 5.0 to 5.4 cm in women; any size with symptoms.'],
  ['Free air on an upright film in a burst ulcer', 'Seen in 30 to 85%. Absence rules out nothing.'],
]);
const bowCases: CaseFile[] = [
  { id: 'case-bowel-vessels-1', topic: 'bowel-vessels', title: 'The kidney stone at 73', setting: 'Community ED without a vascular surgeon. Mr. Petrov, 73, light skin, smoker for 50 years. Left flank pain and a faint in the shower.', src: ['ab-rubano', 'ab-svs', 'ab-nice', 'ab-improve'], takeaway: 'A first "kidney stone" after 60 is an aneurysm until the probe says no.',
    steps: [
      { prompt: 'The triage note reads "renal colic". What is your first test?', data: data([['HR', '104', 'high'], ['BP', '96/60', 'low'], ['Urine', 'trace blood']]), choices: [
        { text: 'Probe on the aorta at the bedside', correct: true, feedback: 'Right. 99% sensitive for an aneurysm, and it takes a minute. Blood in the urine does not clear the aorta.' },
        { text: 'CT for stones, without contrast', feedback: 'It takes a man with low pressure out of the room to look for the wrong disease.' },
        { text: 'Ketorolac and a fluid bolus', feedback: 'The faint and the pressure do not fit a stone.' },
      ] },
      { prompt: 'The aorta is 8.1 cm wide with a layer of clot inside. How did you measure?', choices: [
        { text: 'Outer wall to outer wall, across the vessel', correct: true, feedback: 'Right. Include the clot: the moving blood in the middle is far narrower than the vessel.' },
        { text: 'The black channel in the middle', feedback: 'That misses the clot and can turn 8 cm into 4.' },
        { text: 'Along the length of the vessel on the long view', feedback: 'A slanted cut overstates the width. Measure across.' },
      ] },
      { prompt: 'He is awake and gives his birthday. Pressure 88/54. The nurse hangs 2 L of saline.', choices: [
        { text: 'Stop it; blood ready; act on mind and pulse', correct: true, feedback: 'Right. Hypotensive hemostasis is advised in a conscious patient. No trial has set a number, so watch the mind and the pulse.' },
        { text: 'Run both liters to reach a systolic of 120', feedback: 'A higher pressure can push the clot off the hole, and saline thins the blood.' },
        { text: 'Start norepinephrine to reach 110', feedback: 'It raises the pressure on the tear without giving back any blood.' },
      ] },
      { prompt: 'The nearest vascular center is 35 minutes away. Your CT is free.', choices: [
        { text: 'Call them, send him now with blood on board', correct: true, feedback: 'Right. The goal is repair within 90 minutes of the door. An aneurysm with shock needs no CT here; share the ultrasound images and plan the scan with them.' },
        { text: 'CT first, then decide about the transfer', feedback: 'It costs time and will not change the need to go.' },
        { text: 'Admit him to the ICU here and move him when he is stable', feedback: 'He will not get stable without a repair.' },
      ] },
    ] },
  { id: 'case-bowel-vessels-2', topic: 'bowel-vessels', title: 'Green after the scar', setting: 'Pediatric ED. Hana, 15 years, 52 kg, olive skin. Appendix removed at 11. Cramps and vomiting for a day, now green.', src: ['ab-sbo', 'ab-films', 'ab-sbous', 'ab-afp23'], takeaway: 'An old scar plus green vomit is a blocked bowel. Constant pain and two transition points end the wait.',
    steps: [
      { prompt: 'She walks bent over. What do you need before any CT?', data: data([['HR', '112', 'high'], ['BP', '104/66'], ['Temp', '37.4°C'], ['Mouth', 'dry']]), choices: [
        { text: 'Pregnancy test and a look at the groins', correct: true, feedback: 'Right. She is 15, so test. And a stuck hernia is found by looking, not by CT.' },
        { text: 'A stool sample for culture and blood', feedback: 'It will not explain green vomit after surgery.' },
        { text: 'A trial of oral fluids', feedback: 'Green vomit with cramps means nothing by mouth.' },
      ] },
      { prompt: 'Your probe shows loops 3.4 cm wide with contents swinging back and forth. Meaning?', choices: [
        { text: 'Small bowel obstruction is likely', correct: true, feedback: 'Right. A positive bedside scan raises the odds almost 10-fold. In adults the limit is 2.5 cm.' },
        { text: 'Normal movement of the gut after a meal', feedback: 'Normal loops are narrow and push forward, not back and forth.' },
        { text: 'Ileus from a virus', feedback: 'In ileus the contents hardly move.' },
      ] },
      { prompt: 'Tube in, fluid running. CT: one transition point, no free fluid, wall well fed. Lactate 1.0. Surgery agrees to wait. What tells you it is working?', choices: [
        { text: 'Contrast in the colon on a film within 24 hours', correct: true, feedback: 'Right. The rule comes from adult studies; children’s teams use the same idea.' },
        { text: 'Loud bowel sounds', feedback: 'They are loud above a block as well.' },
        { text: 'A normal white count', feedback: 'It says little about passage and misses early strangulation.' },
      ] },
      { prompt: 'At 14 hours the cramps turn into constant pain. Pulse 138, belly tender on the right.', data: data([['HR', '138', 'high'], ['Temp', '38.4°C', 'high'], ['Lactate', '2.9 mmol/L', 'high']]), choices: [
        { text: 'Operating room now', correct: true, feedback: 'Right. Constant pain, fever and a fast pulse are strangulation. The 72 hours apply only while no danger sign appears.' },
        { text: 'Stronger pain relief, complete the 24 hours', feedback: 'Treat the pain, yes, but the plan has failed. The bowel is dying.' },
        { text: 'Repeat the CT, then discuss', feedback: 'It could only confirm what the bedside shows, and costs an hour.' },
      ] },
    ] },
];

export const DOMAIN: Domain = {
  sources,
  topics: [pain, appy, gib, bow],
  questions: [...painQ, ...appyQ, ...gibQ, ...bowQ],
  flashcards: [...painC, ...appyC, ...gibC, ...bowC],
  cases: [...painCases, ...appyCases, ...gibCases, ...bowCases].map(spread),
  notConfirmed: [
    'The numbers of CODA, APPAC, the 2025 child trial, the US child study, WATERFALL, the transfusion trial, HALT-IT and the endoscopy timing trial come from their abstracts; the later CODA figures come from the surgeons’ news release.',
    'Tokyo 2018 grades and criteria were read in the open 2013 papers, which the 2018 abstracts say were kept unchanged.',
    'The ACG 2021 upper bleeding and 2023 lower bleeding guidelines were read in summaries.',
    'Child doses of octreotide and omeprazole come from one hospital guideline; other hospitals use other ranges.',
    'The pressure to aim for in a ruptured aneurysm is unproven: the UK review found no evidence and no agreed definition.',
    'The chance of a burst appendix by the hour is worked out from one series; the rates in small children are far higher.',
    'Foods and drugs that color the stool, and the bedside look of referred pain, are standard teaching not checked in a trial.',
    'How children with a scar should be given the contrast challenge was not confirmed in a pediatric guideline.',
  ],
};
