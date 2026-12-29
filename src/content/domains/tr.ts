import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// First look: triage, vital signs by age, the child from the doorway, and when a test helps.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `tr-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `tr-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `tr-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));
const no = (text: string, feedback: string) => ({ text, feedback });
const yes = (text: string, feedback: string) => ({ text, correct: true, feedback });
const AB = 'abstract only';

const sources: Source[] = [
  S('esi', 'Emergency Nurses Association. Emergency Severity Index handbook, 5th edition', 2023, 'https://media.emscimprovement.center/documents/Emergency_Severity_Index_Handbook.pdf'),
  S('sax', 'Sax DR and others. Emergency Severity Index and the rate of mistriage in US emergency departments. JAMA Netw Open 2023', 2023, 'https://doi.org/10.1001/jamanetworkopen.2023.3404', AB),
  S('saxkids', 'Sax DR and others. Emergency Severity Index version 4 and triage of pediatric patients. JAMA Pediatr 2024', 2024, 'https://doi.org/10.1001/jamapediatrics.2024.2671', AB),
  S('delay', 'Emergency department undertriage or overtriage, timeliness of care and outcomes. Ann Emerg Med 2026', 2026, 'https://doi.org/10.1016/j.annemergmed.2025.11.018', AB),
  S('delaykids', 'Pediatric triage accuracy, timeliness of care and outcomes. Hosp Pediatr 2026', 2026, 'https://doi.org/10.1542/hpeds.2025-009134', AB),
  S('lwbs', 'Janke AT and others. Monthly rates of patients who left before accessing care, 2017 to 2021. JAMA Netw Open 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9526078/'),
  S('ctas', 'Canadian Triage and Acuity Scale: time targets (table). Oman Med J 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6975254/table/t1', 'secondary table of the Canadian guideline'),
  S('start', 'WikEM. START, JumpSTART and SALT triage', 2026, 'https://www.wikem.org/wiki/Start_triage', 'secondary summary; the federal pages show the steps only as pictures'),
  S('jump', 'US Department of Health and Human Services, CHEMM. JumpSTART pediatric triage algorithm', 2025, 'https://chemm.hhs.gov/jumpstartalgotext.htm', 'text page lists the parameters; order of steps read in the secondary summary'),
  S('oleary', 'O’Leary F and others. Normal ranges and centiles for heart and respiratory rates in children in an emergency department. Arch Dis Child 2015', 2015, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4518754'),
  S('fleming', 'Fleming S and others. Normal ranges of heart rate and respiratory rate in children: systematic review. Lancet 2011', 2011, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3789232/', 'article text; the centile tables sit in a web appendix that was not reached'),
  S('pals', 'US Department of Health and Human Services, CHEMM. Vital signs in children (PALS)', 2025, 'https://chemm.hhs.gov/pals.htm'),
  S('feverkid', 'Temperature, heart rate and respiratory rate in children under 16 in urgent and emergency care (University of Leicester record)', 2022, 'https://figshare.le.ac.uk/articles/journal_contribution/The_association_between_temperature_heart_rate_and_respiratory_rate_in_children_aged_under_16_years_attending_urgent_and_emergency_care_settings_/20134823/1', AB),
  S('feveradult', 'Body temperature and heart rate in adults and children: a local and national study. Am J Emerg Med', 2020, 'https://pubmed.ncbi.nlm.nih.gov/31345594/', AB),
  S('feverrr', 'Bachur RG and others. Temperature-adjusted respiratory rate for the prediction of childhood pneumonia. Acad Pediatr 2019', 2019, 'https://doi.org/10.1016/j.acap.2018.11.015', AB),
  S('sipa', 'Acker SN and others. Pediatric specific shock index accurately identifies severely injured children. J Pediatr Surg 2015', 2015, 'https://doi.org/10.1016/j.jpedsurg.2014.08.009', AB),
  S('news2', 'Royal College of Physicians. National Early Warning Score (NEWS) 2, final report', 2017, 'https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf'),
  S('news2chart', 'NEWS2 observation chart (Gloucestershire Hospitals NHS)', 2017, 'https://gloshospitals.nhs.uk/media/documents/NEWS_2_CHART.pdf', 'hospital copy of the national chart, used for the score bands'),
  S('news2add', 'Royal College of Physicians. NEWS2: additional implementation guidance', 2020, 'https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf'),
  S('sjoding', 'Sjoding MW and others. Racial bias in pulse oximetry measurement. N Engl J Med 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7808260/'),
  S('fawzy', 'Fawzy A and others. Discrepancy in pulse oximetry and delayed identification of treatment eligibility in COVID-19. JAMA Intern Med 2022', 2022, 'https://doi.org/10.1001/jamainternmed.2022.1906', AB),
  S('fdaox', 'FDA. Pulse oximeters for medical purposes: draft guidance', 2025, 'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/pulse-oximeters-medical-purposes-non-clinical-and-clinical-performance-testing-labeling-and'),
  S('medline', 'MedlinePlus Magazine (NIH). Getting an accurate read on pulse oximeters', 2023, 'https://magazine.medlineplus.gov/article/getting-an-accurate-read-on-pulse-oximeters'),
  S('bts', 'O’Driscoll BR and others. BTS guideline for oxygen use in adults in healthcare and emergency settings. 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5531304'),
  S('methb', 'OpenAnesthesia. Methemoglobinemia', 2023, 'https://www.openanesthesia.org/methemoglobinemia/'),
  S('mcgee', 'McGee S and others. Is this patient hypovolemic? JAMA 1999', 1999, 'https://doi.org/10.1001/jama.281.11.1022', AB),
  S('niven', 'Niven DJ and others. Accuracy of peripheral thermometers. Ann Intern Med 2015', 2015, 'https://doi.org/10.7326/M15-1150', AB),
  S('cuff', 'American Family Physician. AHA recommendations for blood pressure measurement', 2005, 'https://www.aafp.org/pubs/afp/issues/2005/1001/p1391.html', 'summary of the AHA statement'),
  S('refill', 'Fleming S and others. Capillary refill time for detecting serious illness in children. PLoS One 2015', 2015, 'https://doi.org/10.1371/journal.pone.0138155', AB),
  S('patnurse', 'Horeczko T and others. The Pediatric Assessment Triangle: accuracy of its application by nurses. J Emerg Nurs 2013', 2013, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4318552'),
  S('patmedic', 'Gausche-Hill M and others. Paramedics accurately apply the Pediatric Assessment Triangle. Prehosp Emerg Care 2014', 2014, 'https://doi.org/10.3109/10903127.2014.912706', AB),
  S('patrev', 'Is this child sick? Usefulness of the Pediatric Assessment Triangle in emergency settings. J Pediatr (Rio J) 2017', 2017, 'https://www.scielo.br/j/jped/a/5d8m7zZKJXcwDV9YM8cgFHx/?lang=en'),
  S('epoch', 'Parshuram CS and others. Bedside pediatric early warning system and mortality (EPOCH). JAMA 2018', 2018, 'https://doi.org/10.1001/jama.2018.0948', AB),
  S('weight', 'Wells M and others. Accuracy of emergency weight estimation systems in children: meta-analysis. Int J Emerg Med 2017', 2017, 'https://doi.org/10.1186/s12245-017-0156-5'),
  S('formula', 'O’Leary F and others. Estimating the weight of ethnically diverse children in an emergency department', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5256403'),
  S('tape', 'Length and weight zones of the Broselow tape (table 7). Int J Emerg Med 2015', 2015, 'https://intjem.biomedcentral.com/articles/10.1186/s12245-015-0078-z/tables/7', 'secondary table; check the edition of your own tape'),
  S('ssckids', 'Surviving Sepsis Campaign. Initial resuscitation algorithm for children', 2026, 'https://sccm.org/getmedia/cde6bdbd-cd1f-4ca9-a394-0673bdaba71b/Initial-Resuscitation-Algorithm-for-Children.pdf'),
  S('arrest', 'American Heart Association. CPR and emergency cardiovascular care algorithms, 2025', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/algorithms'),
  S('sugar', 'Society for Academic Emergency Medicine. Pediatric curriculum: hypoglycemia', 2024, 'https://www.saem.org/about-saem/academies-interest-groups-affiliates2/cdem/for-students/online-education/peds-em-curriculum/endocrine/hypoglycemia'),
  S('ready', 'AAP, ACEP, ENA and ACS. Pediatric readiness in the emergency department: joint policy statement. Ann Emerg Med 2026', 2026, 'https://www.maineaap.org/assets/resources/2026-Joint-Policy-Statement-Pediatric-Readiness-in-the-ED.pdf'),
  S('newgard', 'Newgard CD and others. Emergency department pediatric readiness and mortality. JAMA Netw Open 2023', 2023, 'https://doi.org/10.1001/jamanetworkopen.2022.50941', AB),
  S('flacc', 'Merkel SI and others. The FLACC: a behavioral scale for pain in young children. Pediatr Nurs 1997', 1997, 'https://pubmed.ncbi.nlm.nih.gov/9220806/', AB),
  S('fpsr', 'Hicks CL and others. The Faces Pain Scale-Revised. Pain 2001', 2001, 'https://doi.org/10.1016/S0304-3959(01)00314-1', AB),
  S('pauker', 'Pauker SG, Kassirer JP. The threshold approach to clinical decision making. N Engl J Med 1980', 1980, 'https://doi.org/10.1056/NEJM198005153022003', AB),
  S('fagan', 'Fagan TJ. Nomogram for Bayes’s theorem. N Engl J Med 1975', 1975, 'https://doi.org/10.1056/NEJM197507312930513', 'letter; record only, the scales here are recomputed from the formula'),
  S('lr', 'McGee S. Simplifying likelihood ratios. J Gen Intern Med 2002', 2002, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1495095'),
  S('pecarn', 'Kuppermann N and others. Children at very low risk of clinically important brain injuries (PECARN). Lancet 2009', 2009, 'https://doi.org/10.1016/S0140-6736(09)61558-0', 'abstract only; specificity worked out from its counts'),
  S('cthead', 'Stiell IG and others. Canadian CT Head Rule and New Orleans Criteria compared. JAMA 2005', 2005, 'https://doi.org/10.1001/jama.294.12.1511', AB),
  S('sah', 'Perry JJ and others. Clinical decision rules to rule out subarachnoid hemorrhage. JAMA 2013', 2013, 'https://doi.org/10.1001/jama.2013.278018', AB),
  S('ankle', 'Dowling S and others. Ottawa Ankle Rules in children: meta-analysis. Acad Emerg Med 2009', 2009, 'https://doi.org/10.1111/j.1553-2712.2008.00333.x', AB),
  S('pecbelly', 'Holmes JF and others. Children at very low risk of clinically important blunt abdominal injuries. Ann Emerg Med 2013', 2013, 'https://doi.org/10.1016/j.annemergmed.2012.11.009', AB),
  S('nexus', 'Hoffman JR and others. Clinical criteria to rule out cervical spine injury (NEXUS). N Engl J Med 2000', 2000, 'https://doi.org/10.1056/NEJM200007133430203', AB),
  S('ahrq', 'AHRQ. Diagnostic errors in the emergency department: systematic review', 2022, 'https://psnet.ahrq.gov/issue/diagnostic-errors-emergency-department-systematic-review', 'summary page of the report'),
  S('miss', 'JUCM. Clinicians uncomfortable sending chest pain patients home with low risk of a cardiac event', 2019, 'https://www.jucm.com/clinicians-uncomfortable-sending-chest-pain-patients-home-with-low-risk-mace/', 'article text; its table was a picture'),
  S('choice', 'Hess EP and others. Shared decision making in patients with low risk chest pain. BMJ 2016', 2016, 'https://doi.org/10.1136/bmj.i6165', AB),
  S('croskerry', 'Croskerry P. The importance of cognitive errors in diagnosis and strategies to minimize them. Acad Med 2003', 2003, 'https://doi.org/10.1097/00001888-200308000-00003', AB),
  S('saposnik', 'Saposnik G and others. Cognitive biases associated with medical decisions: systematic review. BMC Med Inform Decis Mak 2016', 2016, 'https://doi.org/10.1186/s12911-016-0377-1', AB),
];

/* ═════════════ 1. triage ═════════════ */
const triage: Topic = {
  id: 'triage', name: 'Triage: who cannot wait', short: 'Triage', pillar: 'first', hue: 350, icon: 'Timer',
  oneLiner: 'Two minutes at the desk decide who is seen now, who waits, and who gets worse in a chair.',
  bigIdeas: [
    'Triage sorts by danger and need, not by diagnosis and not by who came first.',
    'Two questions come before all others: will this patient die without a step right now, and is this a patient who should not wait?',
    'Only then count resources, and only then let the vital signs overrule you.',
    'Undertriage is rare and hurts the sick. Overtriage is common and slows everyone.',
    'A level is a photograph. Look again, because waiting patients change.',
  ],
  tools: ['esi-desk', 'esi-tree', 'mci-sorter'],
  facts: [
    F('Terms', '- Triage: sorting patients by how long they can safely wait.\n- Acuity: how sick and how time-critical.\n- Undertriage: a level that is too calm. Overtriage: a level that is too urgent.\n- Resource (ESI): a kind of test or treatment beyond exam, tablets and bedside checks.\n- LWBS: left without being seen.\n- Mass casualty incident: more patients than the people and equipment on hand can treat at once.', ['esi', 'lwbs']),
    F('Five levels', 'The Emergency Severity Index (ESI), version 5 from 2023, is the usual US scale.\n- 1: needs a lifesaving step now\n- 2: high risk, new confusion, or severe pain or distress\n- 3: stable, two or more resources\n- 4: one resource\n- 5: none', ['esi']),
    F('Point A: a lifesaving step now?', 'Yes means level 1. These count: bag breaths, shocks or pacing, needle to the chest, large fluid volumes or blood, control of heavy bleeding, and epinephrine, naloxone, dextrose or atropine for the crisis.\nTests do not count, however urgent. A stroke that needs a CT is level 2.', ['esi']),
    F('Point B: should this patient wait?', 'Level 2 if any is true:\n- High-risk story: chest pain that may be cardiac, stroke signs, possible ectopic pregnancy, fever with weak immunity, thoughts of self-harm.\n- New confusion, lethargy or disorientation. Unknown usual state counts as new.\n- Severe pain or distress. A score of 7 of 10 or more opens the question; it does not answer it.\nAsk yourself: would I give this patient my last open bed?', ['esi']),
    F('Point C: count kinds, not tests', 'Three blood tubes are one resource. Blood plus a film are two.\n- Counts: lab, ECG or film, CT, MRI or ultrasound, IV fluids, IV, IM or nebulized drugs, specialist, simple procedure (1), complex procedure (2).\n- Free: exam, bedside glucose or dip, saline lock, tablets, tetanus shot, refill, splint, sling, crutches, dressing.', ['esi']),
    F('Point D: the vital sign veto', 'For anyone heading to level 3, compare with these limits (pulse / breathing per minute; SpO2 under 92% at any age):\n- Under 1 month: 190 / 60\n- 1 to 12 months: 180 / 55\n- 1 to 3 years: 140 / 40\n- 3 to 5 years: 120 / 35\n- 5 to 12 years: 120 / 30\n- From 12 years: 100 / 20\nBeyond a limit: look again and consider level 2. Beta blockers can hide a fast pulse.', ['esi']),
    F('Fever in small children', '- 1 to 28 days, above 38.0 °C (100.4 °F): at least level 2.\n- 1 to 3 months, above 38.0 °C: consider 2.\n- From 3 months, above 39 °C (102.2 °F), below 36 °C, vaccines missing or no clear source: 2 or 3.\nThe handbook also prints 38.5 °C for the oldest group, so follow your local rule. The work-up is in [[infant-fever]].', ['esi'], { varies: true }),
    F('How often it goes wrong: adults', 'In 5.3 million adult visits, 32.2% had the wrong level: 3.3% too low, 28.9% too high. ESI put only 65.9% of patients who needed a stabilizing step into level 1 or 2.\nUndertriage was 18.5% more likely in Black than in White patients (95% CI 16.9 to 20.0), and more likely with high-risk drugs or a recent ICU stay.', ['sax']),
    F('How often it goes wrong: children', 'In 1,016,816 visits (ESI version 4) only 34.1% had the right level; 58.5% were too high and 7.4% too low. Undertriage was more common from 6 years, in boys, in children with chronic illness, and in Asian, Black and Hispanic children.', ['saxkids']),
    F('What a wrong level costs', '- Adults who were sick but undertriaged waited 8 minutes longer for care.\n- Low-acuity adults who were overtriaged stayed 42 minutes longer.\n- Very sick children who were undertriaged had orders at 23 minutes instead of 14.\nThese are averages. The harm sits in the few who crash while waiting.', ['delay', 'delaykids'], { updated: 'New 2026' }),
    F('The waiting room is a ward', 'Repeat the look and the vital signs on a clock, and at once when someone says "he looks worse". Median LWBS in US hospitals rose from 1.1% in 2017 to 2.1% at the end of 2021; in the worst twentieth of hospitals it reached 10%. Start pain relief, an ECG or a film from the desk by protocol.', ['lwbs', 'esi']),
    F('Other countries use a clock', 'Canada (CTAS) gives each of five levels a time to physician: now, 15, 30, 60 and 120 minutes. ESI sets no such times: levels 3 to 5 predict work, not minutes. So an ESI 3 and a CTAS 3 are not the same promise.', ['ctas', 'esi'], { varies: true }),
    F('Many casualties at once', '- START (adults): walks, green. No breath after opening the airway, black. Breathing over 30, no wrist pulse or refill over 2 seconds, or cannot follow a command: red. Else yellow.\n- JumpSTART (children): red is breathing under 15 or over 45. A child with a pulse but no breath gets 5 rescue breaths before black. Mind by AVPU, not commands.\n- SALT (all ages): call the walkers, then the wavers; go first to the still ones. Stop bleeding and open airways while sorting.', ['start', 'jump']),
  ],
  traps: [
    'Giving level 1 for an urgent CT. A test is not a lifesaving step.',
    'Counting each blood test as its own resource.',
    'Reading a pulse of 118 the same way in an adult and in a 4-year-old.',
    'Letting a calm voice or a smile overrule vital signs beyond the limit.',
    'Triage once, then never look again.',
    'Black tag for a child who has a pulse and does not breathe, before 5 rescue breaths.',
  ],
};
const triageQ: Question[] = [
  Q('triage', 1, 'A 66-year-old has had a droop of the left face and a weak left arm for 50 minutes. He is awake, breathing 16, SpO2 97%, blood pressure 172/94. Which ESI level?', ['Level 1, because he needs a CT now', 'Level 2', 'Level 3, because he needs a lab and a CT', 'Level 3, then up to 2 for his pressure'], 1, 'Stroke signs are a high-risk story, so he stops at point B with level 2 and goes to the scanner. A CT is a test and not a lifesaving step, so level 1 is wrong. Counting resources is for patients who passed point B, and blood pressure is not one of the point D limits.', ['esi']),
  Q('triage', 2, 'A 10-year-old fell on her hand. The wrist is swollen, fingers pink and warm, pain 5 of 10. She will need an exam, one film, a splint and ibuprofen by mouth. Which level?', ['Level 5', 'Level 3', 'Level 2', 'Level 4'], 3, 'Only the film counts, so she uses one resource and is level 4. The splint, the exam and an oral drug are free in ESI. Level 3 would need two kinds of resources, for example a film and an IV drug.', ['esi']),
  Q('triage', 3, 'Two patients each need blood tests and a chest film, and both have a pulse of 118 with normal breathing and SpO2. One is 4 years old, the other 44. What do you do?', ['Both stay at level 3', 'The adult moves up to 2; the child stays at 3', 'Both move up to level 2', 'The child moves up to 2; the adult stays at 3'], 1, 'The limit for the pulse is 120 at 3 to 5 years and 100 from 12 years, so only the adult is beyond it. Treating both the same ignores that 118 is within the usual range of a 4-year-old in an emergency department.', ['esi', 'oleary']),
  Q('triage', 4, 'After a bus crash a 5-year-old does not breathe. You open the airway: still no breath. You feel a pulse at the wrist. What does JumpSTART tell you to do next?', ['Give 5 rescue breaths', 'Tag black and move on', 'Tag red and move on', 'Start chest compressions'], 0, 'Children often stop breathing before the heart stops, so a pulse earns 5 rescue breaths; breathing again means red, no breath means black. A black tag straight after the airway step is the adult START rule, and full CPR is not part of the first sort.', ['start', 'jump']),
  Q('triage', 5, 'A nurse manager reads that one third of adult visits get the wrong ESI level. Which statement fits the 2023 study of 5.3 million visits?', ['Most errors were levels that were too low', 'Errors were equal across race groups', 'Most errors were levels that were too high', 'ESI caught over 90% of high-acuity patients'], 2, 'Overtriage was 28.9% and undertriage 3.3% of visits. Undertriage was more likely in Black patients, and ESI identified only 65.9% of those who needed a stabilizing step, so the other statements are false.', ['sax']),
  Q('triage', 6, 'A 17-day-old is brought in for "feeling warm". Rectal temperature 38.3 °C (100.9 °F). He is pink, feeds well, pulse 152, breathing 44. What is the lowest acceptable level?', ['Level 5', 'Level 4', 'Level 3', 'Level 2'], 3, 'From 1 to 28 days a temperature above 38.0 °C is at least level 2, because newborns with serious infection can look well. His pulse and breathing are inside the limits for his age, which tempts you toward level 3, but point B has already decided.', ['esi']),
  Q('triage', 7, 'A 58-year-old with asthma was triaged as level 3 two hours ago. His wife says he looks worse. The waiting room is full. What comes first?', ['Look at him and repeat the vital signs now', 'Explain the order in which patients are seen', 'Move him up one place in the line', 'Order a chest film from the desk'], 0, 'A triage level describes one moment, and a relative who reports a change is a reason to reassess at once. Moving him up blindly or ordering a film leaves the key question open: is he now level 2 or level 1?', ['esi', 'lwbs']),
];
const triageC = C('triage', [
  ['ESI level 1', 'Needs a lifesaving step now: breaths, shock, needle, blood, major bleeding control, epinephrine, naloxone, dextrose.'],
  ['ESI level 2: three doors', 'High-risk story, new confusion or lethargy, severe pain or distress.'],
  ['What is an ESI resource?', 'A kind of test or treatment beyond exam, tablets and bedside checks. Many blood tests together are one.'],
  ['Name five things that are not resources', 'Saline lock, oral drug, tetanus shot, splint, bedside glucose.'],
  ['ESI point D limits at 1 to 3 years', 'Pulse over 140, breathing over 40, SpO2 under 92%.'],
  ['ESI point D limits from 12 years', 'Pulse over 100, breathing over 20, SpO2 under 92%.'],
  ['Undertriage', 'A level that is too calm for the danger: 3.3% of adult and 7.4% of child visits in the large California studies.'],
  ['START: three questions after breathing starts', 'Breathing over 30? Refill over 2 s or no wrist pulse? Follows a command? A bad answer to any is red.'],
  ['JumpSTART: what differs from START', 'Breathing limits 15 and 45, 5 rescue breaths if there is a pulse, and AVPU instead of commands.'],
  ['SALT: who is assessed first', 'The ones who lie still or have an obvious threat to life; then those who wave; then those who walk.'],
]);
const triageCases: CaseFile[] = [
  { id: 'case-triage-1', topic: 'triage', title: 'Three at the desk', setting: 'Community emergency department in Florida, Monday 6 PM. One bed is open. Three patients arrive in the same minute.', src: ['tr-esi', 'tr-sax'], takeaway: 'Run the four points in order for each patient. The loudest is seldom the sickest.',
    steps: [
      { prompt: 'Mr. Alvarez, 41, shouts about a cut finger. Mrs. Greene, 79, sits quietly; her son says she did not know his name this morning. Kai, 6, holds his ear and cries. Who gets your first look?', choices: [no('Mr. Alvarez, since he upsets the whole room', 'Noise is distress, but he is awake, breathing and has a small cut. He can hold pressure.'), yes('Mrs. Greene', 'Right. New confusion is a level 2 door. Quiet old patients are easy to miss.'), no('Kai, since children always go first', 'Age alone sets no level. Kai is loud, pink and moving well. Give him pain relief soon.')] },
      { prompt: 'Mrs. Greene: vital signs.', data: data([['Pulse', '88 (takes metoprolol)'], ['BP', '104/58'], ['Breathing', '24', 'high'], ['SpO2', '93%'], ['Temp', '38.4 °C (101.1 °F)', 'high']]), choices: [yes('Level 2: the open bed is hers', 'Right. New confusion plus fever and fast breathing: think of sepsis. Metoprolol holds her pulse down, so 88 is no comfort.'), no('Level 3: she needs a lab, a film and IV drugs', 'You counted resources too early. She stopped at point B.'), no('Level 1, because she may have sepsis', 'She may need much soon, but no lifesaving step is needed this minute. Level 2 and a bed now.')] },
      { prompt: 'Mr. Alvarez needs stitches and a tetanus shot. The finger moves and feels.', choices: [no('Level 3: two resources', 'The tetanus shot is free in ESI.'), no('Level 5: a small wound only', 'Stitches are one simple procedure.'), yes('Level 4', 'Right. One resource.')] },
      { prompt: 'Forty minutes later Kai lies across two chairs, no longer crying. His mother says he has thrown up and the light hurts.', data: data([['Pulse', '138', 'high'], ['Breathing', '28'], ['Temp', '39.6 °C (103.3 °F)', 'high'], ['Look', 'Sleepy, neck held stiffly', 'high']]), choices: [no('Keep level 5 and give ibuprofen for the fever', 'The first level belonged to another child: the one who was crying and moving.'), yes('Change to level 2 and call the clinician to him now', 'Right. Lethargy, a stiff neck and vomiting are a new and dangerous picture. Think of meningitis.'), no('Move him to the front of the level 4 line', 'A small step up hides the danger. He passes through door B.')] },
    ] },
  { id: 'case-triage-2', topic: 'triage', title: 'The school bus', setting: 'Two ambulances, eight children, one adult driver. You are the first clinician on the road.', src: ['tr-start', 'tr-jump'], takeaway: 'In a mass casualty the aim changes: the most good for the most people, seconds per patient, and sort again later.',
    steps: [
      { prompt: 'Children cry on all sides. What is your first act?', choices: [yes('Call out: "Everyone who can walk, come to me"', 'Right. One sentence sorts the green group and shows you who cannot come.'), no('Treat the child who lies nearest to the bus', 'You would spend minutes on one before you know who else is dying.'), no('Tag from the front of the bus to the back', 'SALT goes first to the still ones, not by position.')] },
      { prompt: 'Omar, about 6, sits with a broken forearm.', data: data([['Breathing', '36'], ['Wrist pulse', 'felt'], ['Mind', 'alert, cries']]), choices: [no('Red: breathing over 30', 'That is the adult limit. In JumpSTART the upper limit is 45.'), yes('Yellow', 'Right. Breathing between 15 and 45, a pulse and an alert mind.'), no('Green, since the injury is small', 'Green is for those who walk to you. He could not.')] },
      { prompt: 'Lina, about 3, lies still. No breath. You open the airway: nothing. There is a pulse.', choices: [no('Black', 'Not yet. Children stop breathing first; the heart may still be good.'), no('Start full CPR here', 'She has a pulse, and others wait.'), yes('5 rescue breaths', 'Right. She gasps and breathes on her own: red, first ambulance.')] },
      { prompt: 'The driver, 52, breathes 34 and answers you.', data: data([['Breathing', '34', 'high'], ['Wrist pulse', 'felt'], ['Mind', 'follows commands']]), choices: [no('Yellow, since he talks and follows commands', 'In START the breathing rate is asked first, and over 30 decides.'), yes('Red', 'Right. Over 30 is red in an adult. The same rate made Omar yellow.'), no('Black', 'Black is for no breath after opening the airway.')] },
      { prompt: 'All are tagged. More crews arrive in 6 minutes. What now?', choices: [no('Wait at the ambulance to give a clear report', 'Patients change in 6 minutes.'), yes('Go round again, starting with the reds', 'Right. Sorting is repeated. A yellow with a belly injury may be red by now.'), no('Splint the forearm of Omar while you have time', 'Comfort matters, but first look again at those who can die.')] },
    ] },
];

/* ═════════════ 2. vital-signs ═════════════ */
const vitals: Topic = {
  id: 'vital-signs', name: 'Vital signs by age', short: 'Vital signs', pillar: 'first', hue: 340, icon: 'HeartPulse',
  oneLiner: 'A pulse of 130 is ordinary at 5 months and an alarm at 50 years.',
  bigIdeas: [
    'Judge every number against age, temperature, pain, drugs and the last reading.',
    'Children hold their blood pressure until late. Pulse, breathing and skin speak first.',
    'Breathing rate is the sign most often guessed. Count it for a full minute in a child.',
    'The oximeter estimates. It can be wrong by several points, more so on dark skin, and blind to carbon monoxide.',
    'A trend beats any single value.',
  ],
  tools: ['vitals-by-age', 'news2-lab', 'oximeter-truth'],
  facts: [
    F('Terms', '- Centile: the share of healthy or mildly ill children with a value at or below this one.\n- Tachycardia, tachypnea: pulse or breathing too fast for age.\n- Shock index: pulse divided by systolic pressure.\n- SIPA: shock index with cuts for age.\n- Early warning score: points for each abnormal vital sign, added up.\n- SpO2: saturation read through the skin. SaO2: measured in arterial blood.\n- Occult hypoxemia: SaO2 under 88% while SpO2 reads 92 to 96%.\n- End-tidal CO2 (EtCO2): CO2 at the end of a breath out.', ['oleary', 'sipa', 'sjoding']),
    F('Pulse by age: real children in an ED', 'Median, with the 10th to 90th centile, from 111,696 children without fever in the lowest triage category:\n- Under 3 months: 142 (123 to 165)\n- 6 to 9 months: 131 (115 to 151)\n- 2 years: 117 (99 to 138)\n- 4 to 5 years: 105 (88 to 126)\n- 8 to 11 years: 94 (77 to 116)\n- 12 to 14 years: 86 (69 to 106)', ['oleary']),
    F('Breathing by age', 'Median, with the 10th to 90th centile:\n- Under 3 months: 35 (27 to 47)\n- 6 to 9 months: 29 (24 to 38)\n- 2 years: 24 (20 to 30)\n- 4 to 5 years: 23 (20 to 27)\n- 8 to 11 years: 20 (18 to 24)\n- 12 to 14 years: 20 (16 to 24)', ['oleary']),
    F('Printed ranges disagree with children', 'A review of 69 studies built centile charts and found that the ranges in life support courses do not fit them. The course limit of 140 for the pulse at 2 to 10 years lies above the 99th centile for most of that span, so a truly fast pulse can pass as normal. The course limit of 16 breaths for teenagers lies below their median, so healthy ones look abnormal.', ['fleming', 'pals'], { varies: true }),
    F('What fever adds', '- Pulse: about 12 beats per minute for each 1 °C (1.8 °F) in children, about 7 in adults.\n- Breathing: about 2.6 per minute for each 1 °C under 5 years in a US study; a large UK study found no rise after adjusting for age.\nSubtract the fever share. If the rest is still high, or the pulse stays fast after the fever falls, look for another cause.', ['feverkid', 'feveradult', 'feverrr'], { varies: true }),
    F('Lowest systolic pressure by age (PALS)', '- Term newborn: 60 mmHg\n- 1 to 12 months: 70\n- 1 to 10 years: 70 + 2 x age in years\n- Over 10 years: 90\nBelow the line a child is late in [[shock]]. Above it, shock is still possible.', ['pals']),
    F('Shock index', 'Adults: over 0.9 is a warning. Children need age cuts (SIPA): over 1.22 at 4 to 6 years, over 1.0 at 7 to 12, over 0.9 at 13 to 16.\nThe cuts come from 543 children with severe blunt injury. The adult cut flagged 50% of them, SIPA 28%, and SIPA picked out more of those who bled or died. There is no published cut here for children under 4.', ['sipa']),
    F('NEWS2 for adults', 'Seven items: breathing, SpO2, oxygen use, systolic pressure, pulse, mind, temperature.\n- 0 to 4: low. A single item with 3 points: urgent ward review.\n- 5 or 6: urgent review, within 60 minutes when new; hourly checks.\n- 7 or more: emergency team, within 30 minutes when new; continuous monitoring.\nExtra oxygen adds 2 points. New confusion adds 3. Not for under 16 or in pregnancy.', ['news2', 'news2chart', 'news2add']),
    F('Oximeter: the error band', 'A reading of 90% generally means a true value between 86 and 94%. Cold hands, poor flow, movement, nail polish and thick or dark skin add error. Check that the pulse on the oximeter matches the monitor and that the wave is clean.', ['medline']),
    F('Oximeter: dark skin', 'With a reading of 92 to 96%, the arterial value was under 88% in 11.7% of Black and 3.6% of White patients. In 2022 the reading ran 1.2 points higher in Black and 1.7 in Asian than in White patients, and Black patients were found eligible for treatment 1 hour later.\nAct on the breathing and the mind. Get an arterial gas when the decision hangs on 2 or 3 points. FDA testing rules from January 2025 are still a draft.', ['sjoding', 'fawzy', 'fdaox'], { updated: 'Checked December 2026' }),
    F('Oximeter: two gases that fool it', '- Carbon monoxide: the light cannot tell it from oxygen, so the reading looks normal. Give oxygen by reservoir mask and send co-oximetry. [[smoke-co]]\n- Methemoglobin: the reading drifts to about 85% and stays there whatever oxygen you give. Blood looks brown.', ['bts', 'methb']),
    F('Standing blood pressure', 'For blood loss in adults, a pulse rise of 30 or more on standing, or dizziness that stops the test, is 98% specific. It finds 97% of large losses but only 22% of moderate ones. Mild dizziness means nothing. Low pressure lying down is found in only one third, even after losing over a liter. Skip the test if the patient is already unstable.', ['mcgee']),
    F('Temperature and cuff', '- Forehead, ear, armpit and mouth thermometers miss fever: sensitivity 64%, specificity 96%. When a tenth of a degree changes the plan, as in a young infant, measure rectally.\n- Cuff bladder: width at least 40% and length about 80% of the arm around. A small cuff reads too high.\n- Any low pressure from a machine in a sick child: repeat by hand.', ['niven', 'cuff', 'ready']),
  ],
  traps: [
    'Calling a pressure of 88/50 fine in a 14-year-old because "children run low". From 10 years the floor is 90.',
    'Blaming fever for a pulse of 180 without doing the sum.',
    'Trusting 98% on the oximeter after a house fire.',
    'Using NEWS2 in a child or a pregnant patient.',
    'Writing 16 or 20 for the breathing rate without counting.',
    'Forgetting beta blockers: a pulse of 85 can be the ceiling, not the truth.',
  ],
};
const vitalsQ: Question[] = [
  Q('vital-signs', 1, 'A 3-year-old with a cold has a temperature of 40.0 °C (104 °F) and a pulse of 158. She smiles, drinks, and refill is 1 second. How much of the pulse can the fever explain?', ['About 37 beats per minute', 'About 7 beats per minute', 'About 80 beats per minute', 'None: fever does not change the pulse'], 0, 'Three degrees above 37 times about 12 beats gives 37, so her pulse without fever would be near 121, inside the usual range at 3 years. Seven beats is the rise for a single degree in adults, and 80 would need a much larger effect. Check again when the fever has fallen.', ['feverkid', 'oleary']),
  Q('vital-signs', 2, 'A 5-year-old has vomited for two days. Pulse 162, blood pressure 84/56, refill 4 seconds, quiet. Which statement is right?', ['No shock: 84 is above the limit for his age', 'Shock: 84 is below the limit for his age', 'Shock is present although 84 is above the limit', 'The pressure is too low to be measured right'], 2, 'His lowest acceptable systolic is 70 + 2 x 5 = 80, so 84 passes. Shock is judged by poor flow: fast pulse, slow refill and a quiet child, and the pressure falls late. Waiting for a value under 80 wastes the time in which fluid works best.', ['pals', 'refill']),
  Q('vital-signs', 3, 'A 71-year-old with pneumonia: breathing 25, SpO2 93% on 2 L oxygen, blood pressure 112/64, pulse 104, temperature 38.6 °C, alert. What is the NEWS2 total?', ['6', '7', '8', '9'], 3, 'Breathing 25 gives 3, SpO2 93 gives 2, oxygen gives 2, pulse 104 gives 1, temperature 38.6 gives 1, and pressure and mind give 0: 9 in all. Leaving out the oxygen gives 7, a common slip. Seven or more calls the emergency response.', ['news2chart', 'news2']),
  Q('vital-signs', 4, 'A family of three has headache and nausea on a cold morning with a generator in the garage. All read 98 to 99% on the oximeter. What do the readings tell you?', ['Carbon monoxide is ruled out', 'Nothing about carbon monoxide', 'They have methemoglobin', 'Their exposure was mild'], 1, 'Hemoglobin that carries carbon monoxide looks like oxygenated hemoglobin to a standard oximeter, so the number stays high. It neither excludes nor grades the poisoning. Methemoglobin pulls the reading down to about 85%. Give reservoir oxygen and send co-oximetry.', ['bts', 'methb']),
  Q('vital-signs', 5, 'A 34-year-old Black man with pneumonia reads 93% and looks tired, breathing 30. The plan is to send him home if his oxygen is truly above 90%. What next?', ['Send him home, since 93% is above 90%', 'Change the probe to the other hand and discharge if it is the same', 'Add 2 points to the reading and decide', 'Take an arterial gas before deciding'], 3, 'In patients like him 11.7% with a reading of 92 to 96% had an arterial value under 88%, three times the share in White patients, and he is working hard. A fixed correction does not work, because the error varies from person to person, and another finger repeats the same error.', ['sjoding', 'medline']),
  Q('vital-signs', 6, 'An 8-year-old hit by a car has a pulse of 128 and a blood pressure of 104/70. Which reading of the shock index is right?', ['1.23: normal, since the cut is 1.22 at all ages', '1.23: high for her age, where the cut is 1.0', '0.81: normal for her age', '1.23: cannot be used before 16 years'], 1, '128 divided by 104 is 1.23, and at 7 to 12 years a value over 1.0 marks children with worse injuries. The cut of 1.22 belongs to ages 4 to 6. The figure 0.81 comes from dividing the wrong way round.', ['sipa']),
  Q('vital-signs', 7, 'A 45-year-old with black stools has a pulse of 96 lying down and 132 standing, with a blood pressure of 118/72 lying down. What does the test show?', ['A large blood loss is likely', 'Nothing, since the pressure is normal', 'An anxious patient', 'A small loss that needs no action'], 0, 'A rise of 30 beats or more on standing is 98% specific for blood loss, and it is seen in nearly all large bleeds. A normal pressure lying down is no comfort: it stays normal in two thirds of people even after a loss of up to 1,150 mL.', ['mcgee']),
];
const vitalsC = C('vital-signs', [
  ['Median pulse: under 3 months, 2 years, 8 to 11 years', '142, 117 and 94 per minute in children without fever in an ED.'],
  ['Median breathing: under 3 months, 2 years, 12 to 14 years', '35, 24 and 20 per minute.'],
  ['Fever and pulse', 'About 12 beats per 1 °C in children, 7 in adults.'],
  ['Lowest systolic pressure at 6 years', '70 + 2 x 6 = 82 mmHg.'],
  ['Shock index', 'Pulse divided by systolic pressure. Adult warning over 0.9.'],
  ['SIPA cuts', 'Over 1.22 at 4 to 6 years, 1.0 at 7 to 12, 0.9 at 13 to 16.'],
  ['NEWS2 triggers', 'Any single 3; total 5 or 6 urgent; 7 or more emergency.'],
  ['Occult hypoxemia', 'SaO2 under 88% while the oximeter shows 92 to 96%.'],
  ['Oximeter reads 85% and does not move with oxygen', 'Think of methemoglobin.'],
  ['Cuff too small', 'Reads too high. Bladder width at least 40% and length about 80% of the arm around.'],
]);
const vitalsCases: CaseFile[] = [
  { id: 'case-vital-signs-1', topic: 'vital-signs', title: 'The pulse that would not come down', setting: 'Pediatric emergency department. Amara, 20 months, 11 kg, dark brown skin, fever since yesterday.', src: ['tr-oleary', 'tr-feverkid', 'tr-pals', 'tr-ssckids', 'tr-refill'], takeaway: 'Do the fever sum, treat the fever, look again. A pulse that stays high has its own cause.',
    steps: [
      { prompt: 'First numbers. She lies on her father.', data: data([['Temp', '39.5 °C (103.1 °F)', 'high'], ['Pulse', '188', 'high'], ['Breathing', '40', 'high'], ['BP', '88/52'], ['SpO2', '98%']]), choices: [no('All of the pulse is fever', '2.5 degrees times 12 gives about 31. That leaves 157, still above the 90th centile (145) at her age.'), yes('Fever explains about 31 beats; 157 is still too fast', 'Right. Give an antipyretic, look at skin and mind now, and plan a second reading.'), no('The pressure is normal, so the pulse does not matter', 'Her floor is 72. A child holds pressure until late.')] },
      { prompt: 'Where do you look for poor flow on her skin?', choices: [no('The back of the hand: is it pale?', 'Hard to read on dark skin.'), yes('Palms, soles, gums, inner lids, and refill at the sternum', 'Right. Pallor shows where there is little pigment. Her palms are gray and refill is 4 seconds.'), no('The cheeks: are they red?', 'Redness is easy to miss and tells little about flow.')] },
      { prompt: 'After 45 minutes and ibuprofen.', data: data([['Temp', '37.9 °C (100.2 °F)'], ['Pulse', '178', 'high'], ['Refill', '4 s', 'high'], ['Mind', 'sleepy, no protest at the IV', 'high']]), choices: [no('Repeat ibuprofen and look again in 4 hours', 'The fever has gone and the pulse has not.'), no('Send her home with fluids by mouth', 'A sleepy child with slow refill is in shock.'), yes('Treat as septic shock now', 'Right. The pulse has lost its excuse. Refill over 3 seconds is specific, not sensitive.')] },
      { prompt: 'First fluid step for 11 kg? The hospital has a pediatric ICU.', choices: [yes('110 to 220 mL of balanced crystalloid, then examine again', 'Right: 10 to 20 mL/kg at a time, with a look at liver, lungs and flow after each. Antibiotics run in parallel. See the Sepsis page.'), no('500 mL as fast as it goes', 'That is 45 mL/kg in one step, with no pause to look for overload.'), no('Maintenance fluid at 45 mL per hour', 'Maintenance does not treat shock.')] },
    ] },
  { id: 'case-vital-signs-2', topic: 'vital-signs', title: 'Ninety-nine percent', setting: 'Suburban emergency department, January. Mr. Lindqvist, 67, light skin, takes carvedilol, headache and one fall.', src: ['tr-bts', 'tr-news2chart', 'tr-news2', 'tr-medline'], takeaway: 'Each device has blind spots, and so does each score. Ask what could make this number look normal.',
    steps: [
      { prompt: 'Numbers at the desk. The furnace broke, and he used a charcoal grill indoors.', data: data([['Pulse', '84'], ['BP', '128/76'], ['Breathing', '22', 'high'], ['SpO2', '99%'], ['Temp', '36.4 °C'], ['Mind', 'slow, asks the same question twice', 'high']]), choices: [no('SpO2 99%: no oxygen needed', 'The oximeter counts carbon monoxide hemoglobin as oxygenated.'), yes('Reservoir oxygen now, and send co-oximetry', 'Right. The story outranks the number.'), no('Wait for the blood result, then decide on oxygen', 'Treatment is cheap and safe. The wait is not.')] },
      { prompt: 'What is his NEWS2 on arrival (new confusion, breathing 22, air)?', choices: [no('2', 'Breathing 22 gives 2, but new confusion adds 3.'), yes('5', 'Right: 2 + 3. It crosses the trigger for urgent review, although pulse, pressure and SpO2 look fine.'), no('7', 'That adds 2 points for oxygen he was not yet getting.')] },
      { prompt: 'His pulse is 84. Is that reassuring?', choices: [yes('No: carvedilol limits the rise', 'Right. A beta blocker can cap the pulse, so the score may understate the danger.'), no('Yes: a normal pulse rules out serious poisoning', 'Neither the drug nor the gas allows that conclusion.'), no('Yes, but only if the ECG is normal', 'The ECG matters for his heart. It does not undo the drug effect on the pulse.')] },
      { prompt: 'His wife waits outside in the car. She has a mild headache.', choices: [no('Give her the leaflet about headaches', 'She breathed the same air.'), no('Check her SpO2, and send her home if it is normal', 'The same blind spot, one person later.'), yes('Bring her in, give oxygen, test her too', 'Right. Ask who else is in the house, pets included, and have the fire department clear it.')] },
    ] },
];

/* ═════════════ 3. sick-child ═════════════ */
const child: Topic = {
  id: 'sick-child', name: 'The sick child from the doorway', short: 'Sick child', pillar: 'first', hue: 325, icon: 'Baby',
  oneLiner: 'Look, listen and look at the skin for 30 seconds, hands in your pockets, and you know how fast to move.',
  bigIdeas: [
    'Three sides decide: appearance, work of breathing, circulation to the skin.',
    'The pattern of bad sides names the problem and the first act, before any diagnosis.',
    'Appearance is the strongest side and the one clinicians agree on most.',
    'A noisy, working child is still fighting. A quiet chest in a tired child is worse.',
    'Weigh in kilograms. If you cannot, ask the parent or use a length tape, never an age formula by choice.',
  ],
  tools: ['pat-door', 'breathing-signs', 'kid-weight'],
  facts: [
    F('Terms', '- PAT: Pediatric Assessment Triangle, a look from the door without touching.\n- Retractions: skin pulled in between or below the ribs or above the breastbone with each breath in.\n- Nasal flaring: nostrils open wide on breathing in.\n- Grunting: a short sound at the end of each breath out, against half-closed cords.\n- Head bobbing: the head nods with each breath because neck muscles pull.\n- Mottling: a patchy net pattern from uneven skin flow.\n- PEWS: pediatric early warning score.', ['patrev', 'patnurse']),
    F('Side 1: appearance', 'TICLS: Tone, Interactiveness, Consolability, Look or gaze, Speech or cry. Judge against the age: a 3-week-old does not smile, a 9-month-old should mistrust you. Poor appearance means the brain gets too little oxygen, sugar or blood, or has its own illness.', ['patrev']),
    F('Side 2: work of breathing', 'Listen from the door, then look at posture, nostrils and chest.\n- Snore or stridor: above the chest.\n- Wheeze: small airways.\n- Grunt: stiff or wet lungs.\nThe sound tells you where; the number and height of the retractions tell you how bad. Levels and causes: [[child-breathing]].', ['patrev', 'patnurse']),
    F('Side 3: circulation to the skin', 'Look for pallor, mottling and blue-gray color. On brown and black skin look at tongue, gums, lips, inner lids, palms, soles and nail beds. Cool light skin in a cold room can mottle too: warm the child and look again.', ['patrev']),
    F('The pattern gives the name', 'Bad sides:\n- none: stable\n- breathing only: respiratory distress\n- breathing and appearance: respiratory failure\n- skin, with or without appearance: shock\n- appearance only: brain or metabolic problem\n- all three: cardiopulmonary failure', ['patnurse']),
    F('First act for each pattern', '- Distress: position of comfort, oxygen if low, treat the cause.\n- Failure: open the airway, bag breaths ready at once.\n- Shock: oxygen, IV or bone access, fluid 10 to 20 mL/kg at a time where intensive care is at hand, reassess each time ([[shock]]).\n- Brain or metabolic: airway, glucose now, then seizure, infection, poisoning, injury.\n- All three: bag breaths; compressions if there is no pulse ([[cardiac-arrest]]).\nThese first acts are standard life support steps; the triangle papers name patterns, not treatments.', ['patnurse', 'ssckids', 'arrest']),
    F('How good is the triangle?', 'Triage nurses, 528 children: a stable triangle cut the odds of instability about eightfold (LR 0.12, 95% CI 0.06 to 0.25). For the named patterns LR+ was 12 for failure, 7 for brain or metabolic, 4.2 for shock, 49 for all three.\nParamedics: sensitivity 77.4% (72.6 to 81.5), specificity 90.0% (87.1 to 91.5) for instability. One in four or five unstable children looked fine, so go on to hands and numbers.', ['patnurse', 'patmedic']),
    F('Where clinicians disagree', 'Three raters agreed well on appearance (kappa 0.70), poorly on breathing (0.24) and on skin (0.32). Say what you see, "pulling in under the ribs", instead of "mild distress".', ['patnurse']),
    F('Capillary refill', 'Press a warm finger or the breastbone until pale, let go, count. A slow refill makes death about four times as likely (LR+ 4.5, specificity 92%), but it finds only 35% of the children who die. Slow is a red flag. Normal is no comfort.', ['refill']),
    F('Weight without a scale', 'Share of estimates within 10% of the true weight:\n- Length tape plus body shape (PAWPER): 78%\n- Mercy method (arm length and girth): 71%\n- Parent: 70%\n- Broselow length tape: 56%\nAge formulas: only about 65% land even within 20%, and the 2017 meta-analysis says to stop using them. If you have nothing else: 2 x age + 8 at 1 to 5 years, 3 x age + 7 at 6 to 12.', ['weight', 'formula', 'tape']),
    F('Low sugar in a sick child', 'Measure glucose in every child with poor appearance. IV dextrose 0.25 to 0.5 g/kg is 2.5 to 5 mL/kg of the 10% solution. Recheck within minutes. See [[glucose-hormones]].', ['sugar']),
    F('Pain by age', '- Under about 4 years or no speech: FLACC (face, legs, activity, cry, consolability), 0 to 2 each, total 0 to 10.\n- From 4 years: Faces Pain Scale-Revised, six faces, scored 0 to 10 by the child.\n- Older: a number from 0 to 10.\nTreat pain first; the exam gets better. Doses: [[pain-relief]].', ['flacc', 'fpsr']),
    F('Early warning scores and readiness', 'The Bedside PEWS trial (21 hospitals, 144,539 discharges) did not lower deaths: 1.93 against 1.56 per 1,000 (P = .96). Use a score to trigger a look, not to replace one.\nReadiness does go with survival: in the best-prepared quarter of US emergency departments the odds of death were 0.24 for ill and 0.40 for injured children against the least prepared. The February 2026 joint statement asks for weight in kilograms only, a full set with blood pressure and mental status, and a physician and a nurse in charge of pediatric care.', ['epoch', 'newgard', 'ready'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Undressing and separating a child who sits forward and drools. Leave them on the lap.',
    'Reading a chest that has gone quiet as improvement.',
    'Checking color only on the back of a brown hand.',
    'Waiting for low blood pressure before saying shock.',
    'Writing the weight in pounds, or both units.',
    'Dismissing "he is not himself" from a parent who knows him.',
  ],
};
const childQ: Question[] = [
  Q('sick-child', 1, 'From the door: a 10-month-old lies limp, does not look at you, breathes quietly with no retractions, and has a pink tongue and warm feet. What is the pattern and the first test?', ['Shock: lactate', 'Brain or metabolic: glucose', 'Respiratory failure: blood gas', 'Stable: no test'], 1, 'Only appearance is bad, which points to the brain or metabolism, and low sugar is the cause you can find and fix in a minute. Shock needs bad skin circulation, and failure needs abnormal breathing. A limp child is never stable, even with pink skin.', ['patnurse', 'sugar']),
  Q('sick-child', 2, 'A 4-year-old with asthma had loud wheeze and deep retractions. After an hour the chest is quiet, she is drowsy and breathes 18. What has happened?', ['She is tiring', 'The albuterol worked', 'She has fallen asleep at last', 'The wheeze moved to the upper airway'], 0, 'Less noise with a drowsy child means less air is moving: respiratory failure. Improvement would give a brighter child with softer sounds and less pulling. Prepare bag breaths and call for help.', ['patrev', 'patnurse']),
  Q('sick-child', 3, 'A 6-year-old arrives in arrest without a scale. His mother is here. Which weight is most likely to be close?', ['3 x 6 + 7 = 25 kg', 'Your own guess by eye', 'The weight his mother knows', 'The average on the growth chart'], 2, 'Parents land within 10% of the truth in about 70% of cases, better than the Broselow tape at 56%, and age formulas are the weakest. A length tape that also grades body shape does best of all, if you have one at hand.', ['weight']),
  Q('sick-child', 4, 'You examine a 2-year-old with very dark skin for poor flow and low oxygen. Which set of places helps most?', ['Forearms, cheeks and shins', 'Back of the hands, forehead and neck', 'Earlobes, elbows and knees', 'Tongue, gums, palms and soles'], 3, 'Pallor and blue-gray color show where there is little pigment: tongue, gums, inner lids, palms, soles and nail beds. The other lists name pigmented skin, where the change can be invisible until late.', ['patrev']),
  Q('sick-child', 5, 'Capillary refill is 1 second in a febrile 3-year-old who will not play. What does the normal result do?', ['It rules out serious infection', 'It lowers the risk only a little', 'It proves that the pressure is normal', 'It makes blood tests unnecessary'], 1, 'Refill has a specificity of 92% but a sensitivity of 35% for death, so the negative likelihood ratio is 0.71: the odds hardly move. A slow refill would have been a red flag. His poor appearance still needs an answer.', ['refill']),
  Q('sick-child', 6, 'A hospital wants a pediatric early warning score to lower deaths on its wards. What did the EPOCH trial show for Bedside PEWS?', ['Deaths did not fall', 'Deaths fell by half', 'Deaths rose clearly', 'The trial was stopped early for benefit'], 0, 'All-cause mortality was 1.93 per 1,000 discharges with the score and 1.56 with usual care (P = .96), so there was no benefit and no proven harm. Late deterioration events were somewhat fewer, which is why many hospitals still use a score as a prompt.', ['epoch']),
  Q('sick-child', 7, 'A 15-month-old sits on her mother with loud stridor, pulling above the breastbone, pink, and angry at you. Which first step fits the triangle?', ['Lay her flat to look into the throat', 'Give a fluid bolus', 'Keep her on the lap and treat the upper airway', 'Give bag breaths at once'], 2, 'Breathing is bad, appearance and skin are good: respiratory distress from the upper airway. Calm and position keep air moving while you give croup treatment. Lying flat and a tongue blade can close a narrow airway, and bag breaths belong to failure.', ['patnurse', 'patrev']),
];
const childC = C('sick-child', [
  ['Three sides of the PAT', 'Appearance, work of breathing, circulation to the skin.'],
  ['TICLS', 'Tone, Interactiveness, Consolability, Look or gaze, Speech or cry.'],
  ['PAT: breathing bad, the rest good', 'Respiratory distress.'],
  ['PAT: breathing and appearance bad', 'Respiratory failure: be ready to give breaths.'],
  ['PAT: skin bad, breathing normal', 'Shock.'],
  ['PAT: appearance bad alone', 'Brain or metabolic problem. Check glucose now.'],
  ['Grunting', 'Sound at the end of breathing out against half-closed cords: stiff or wet lungs.'],
  ['Best ways to know weight without a scale', 'Length plus body shape tape (78% within 10%), Mercy (71%), parent (70%).'],
  ['FLACC', 'Face, Legs, Activity, Cry, Consolability; 0 to 2 each; for children who cannot say.'],
  ['Slow refill: what it means', 'LR+ about 4.5 for death. A normal refill does not reassure.'],
]);
const childCases: CaseFile[] = [
  { id: 'case-sick-child-1', topic: 'sick-child', title: 'Quiet on the shoulder', setting: 'Emergency department, February. Mateo, 5 months, light brown skin, third night of cough. You stand in the doorway.', src: ['tr-patnurse', 'tr-patrev', 'tr-oleary', 'tr-esi', 'tr-weight'], takeaway: 'Name the sides, name the pattern, do the first act. Then take the history.',
    steps: [
      { prompt: 'He rests on his mother\'s shoulder, eyes half open, no glance at you. Ribs pull in, nostrils flare, and there is a short sound with each breath out. Tongue pink. Which pattern?', choices: [no('Respiratory distress', 'His appearance is bad too. Distress has a child who still engages.'), yes('Respiratory failure', 'Right. Breathing and appearance are bad, skin is good.'), no('Shock', 'Shock needs poor skin circulation. His tongue is pink.')] },
      { prompt: 'What does the short sound at the end of each breath out mean?', choices: [no('Upper airway swelling', 'That gives noise on breathing in.'), yes('Stiff or wet lungs that he tries to hold open', 'Right. Grunting is his own way to keep pressure in the air sacs.'), no('Pain in the belly', 'Belly pain can make a baby moan, not with every breath and flaring nostrils.')] },
      { prompt: 'First minute.', data: data([['SpO2', '84%', 'low'], ['Breathing', '68', 'high'], ['Pulse', '184', 'high'], ['Refill', '2 s']]), choices: [yes('Open the airway, oxygen, bag and mask in hand, call help', 'Right. He may stop at any time.'), no('Chest film first, to know what you treat', 'Pictures wait until air moves.'), no('Move him to his back on the bed and take blood', 'Lying flat and crying can end his reserve.')] },
      { prompt: 'You need drugs by weight. No scale in the room.', choices: [no('Use the age formula', 'It misses by more than 20% in about one of three children.'), yes('Ask mother: he was weighed 4 days ago, 7.2 kg', 'Right. Write 7.2 kg, in kilograms only, and confirm with a scale later.'), no('Guess 10 kg to keep the math easy', 'That overdoses him by almost 40%.')] },
      { prompt: 'On high flow oxygen he turns to his mother and cries.', choices: [no('The crying shows that he is worse', 'He could not cry before. A strong cry is good tone and air.'), no('He is well: take the oxygen away', 'He is better on support, not cured.'), yes('Appearance is back: distress now, keep watching', 'Right. The pattern moved from failure to distress. Run the triangle again after every step.')] },
    ] },
  { id: 'case-sick-child-2', topic: 'sick-child', title: 'She is just tired', setting: 'Urgent care. Nia, 4 years, dark skin, vomiting since yesterday after a birthday party. The clinic is busy.', src: ['tr-patnurse', 'tr-sugar', 'tr-refill', 'tr-ssckids', 'tr-pals', 'tr-formula'], takeaway: 'Tired is an appearance finding. Check glucose, skin in the right places, and a pressure by hand.',
    steps: [
      { prompt: 'She lies across two chairs and does not lift her head when you say hello. Breathing is quiet. What do you do?', choices: [no('Let her sleep and see the next patient', 'A 4-year-old should react to a stranger.'), yes('Go to her now and finish the triangle', 'Right. Appearance is bad. Look at the skin next.'), no('Ask for a urine sample first', 'A test does not replace a look.')] },
      { prompt: 'Where will you see poor flow?', choices: [yes('Gums, palms, soles, and a refill count', 'Right. Gums pale, palms gray, refill 4 seconds: shock pattern.'), no('Arms and cheeks', 'Dark skin there hides pallor.'), no('Nowhere: use the pressure', 'Pressure falls last. Here it is 92/60, above her floor of 78.')] },
      { prompt: 'Two things in the first five minutes?', data: data([['Pulse', '166', 'high'], ['Breathing', '26'], ['BP', '92/60'], ['Bedside glucose', '41 mg/dL (2.3 mmol/L)', 'low']]), choices: [no('Juice by mouth, then a film of the belly', 'She is too drowsy to drink safely.'), yes('Dextrose and a fluid bolus by IV', 'Right. Both the sugar and the flow are failing.'), no('Ondansetron tablet, then sips', 'Good for a bright child with mild dehydration, not for her.')] },
      { prompt: 'Weight 16 kg on the scale. How much 10% dextrose?', choices: [no('8 mL', 'That is 0.05 g/kg, far too little.'), no('160 mL', 'That is 1 g/kg, twice the upper dose.'), yes('40 to 80 mL', 'Right: 2.5 to 5 mL/kg gives 0.25 to 0.5 g/kg. Recheck within minutes.')] },
      { prompt: 'After dextrose and 20 mL/kg she asks for her doll. Pulse 128, refill 2 seconds. Where to?', choices: [yes('Transfer to a hospital with pediatric beds', 'Right. She needed two rescues in an hour. The cause and the next hours need watching.'), no('Home with a recheck tomorrow', 'She has shown that she can run out of sugar and volume at home.'), no('Wait in the clinic until closing time', 'The clinic cannot watch her overnight.')] },
    ] },
];

/* ═════════════ 4. test-thresholds ═════════════ */
const tests: Topic = {
  id: 'test-thresholds', name: 'When a test helps', short: 'Testing', pillar: 'first', hue: 200, icon: 'Gauge',
  oneLiner: 'A test is worth doing only if one of its answers would change what you do next.',
  bigIdeas: [
    'Start with a number: how likely is the disease before the test?',
    'Below the testing threshold, stop. Above the treatment threshold, treat. Test in between.',
    'Likelihood ratios move probability. A result near 1 moves nothing.',
    'Most emergency rules work in one direction: they take people out of the scanner, they do not send people in.',
    'No rule gives zero misses. Name the miss rate you accept, and tell the patient.',
    'Most missed diagnoses start with a thought that closed too soon.',
  ],
  tools: ['threshold-lab', 'rule-in-people', 'bias-spotter'],
  facts: [
    F('Terms', '- Pretest probability: chance of disease before the test. Posttest: after it.\n- Prevalence: share of a group with the disease.\n- Sensitivity: share of the sick with a positive test.\n- Specificity: share of the well with a negative test.\n- Positive likelihood ratio (LR+): sensitivity / (1 - specificity).\n- Negative likelihood ratio (LR-): (1 - sensitivity) / specificity.\n- Predictive value: chance that a positive (or negative) result is right in this group.\n- Gestalt: your overall judgment without a score.', ['lr', 'pauker']),
    F('The two thresholds', 'Pauker and Kassirer (1980) named two lines.\n- Testing threshold: below it, the harm of the test and of its false positives is larger than the gain. Do not test.\n- Test-treatment threshold: above it, even a negative test would not stop you. Treat.\nOnly the zone between is for testing.', ['pauker']),
    F('What moves the lines', '- Treatment that helps a lot and harms little: both lines move down, so you treat on suspicion (dextrose, epinephrine).\n- Dangerous treatment: the treatment line moves up, so you want proof first.\n- Risky or painful test: the testing zone shrinks from both sides.\n- Better test: the zone widens.', ['pauker']),
    F('From odds to probability', 'Odds = p / (1 - p). Posttest odds = pretest odds x LR. Then p = odds / (1 + odds).\nExample: pretest 40% is odds 0.67. LR 2 gives odds 1.33, which is 57%. Fagan\'s chart (1975) does this with a ruler; the tool below draws it live.', ['fagan', 'lr']),
    F('The bedside shortcut', 'Between 10 and 90% pretest, add or subtract points:\n- LR 2, 5, 10: +15, +30, +45\n- LR 0.5, 0.2, 0.1: -15, -30, -45\nThe result is within 10 points of the exact value. Outside that range, calculate.', ['lr']),
    F('The same test in two patients', 'A test with LR- 0.1:\n- Pretest 5%: a negative result leaves 0.5%. Done.\n- Pretest 60%: a negative result leaves 13%. Not done.\nSo "the test was negative" means little without the pretest number. Work it out in the threshold tool.', ['lr']),
    F('One-way rules', 'PECARN, Canadian CT head, Ottawa ankle, NEXUS and Ottawa SAH were built to miss almost nobody. Their specificity is low: 60%, 51%, about 31%, 13% and 15%; the PECARN belly rule reaches 43%. A negative rule spares a test. A positive rule only means "not cleared": most such patients are well.', ['pecarn', 'cthead', 'ankle', 'nexus', 'sah', 'pecbelly']),
    F('Read the interval, not only the 100%', 'PECARN found 25 of 25 injuries under 2 years: sensitivity 100%, but the 95% CI runs from 86.3 to 100%. The Ottawa SAH rule found 132 of 132, with a CI from 97.2%. "100%" from few cases is a smaller promise.', ['pecarn', 'sah']),
    F('Right patient, right rule', 'A rule holds only for people like those in its study. The Ottawa SAH rule needs an alert patient with a headache that peaked within 1 hour and a normal neurologic exam. The Canadian CT head rule needs a blackout, amnesia or confusion after a blow. Used outside that group, sensitivity is unknown and testing often rises.', ['sah', 'cthead']),
    F('Spectrum', 'Sensitivity and specificity are not fixed properties. A test studied in very sick and very well people looks better than in the unclear middle that you see at night. Ask who was in the study before you borrow its numbers.', ['lr', 'pauker']),
    F('How low is low enough?', 'There is no agreed miss rate. Among 509 clinicians asked about cardiac events after discharge, 47% wanted 1 in 1,000 or lower and 29% accepted 1 to 2%. Pushing toward zero adds false positives, radiation, bleeding and beds. Your department should name its number; the chest pain pathway is in [[chest-pain]].', ['miss'], { varies: true }),
    F('Decide with the patient', 'When the risk is low and both paths are reasonable, show the number: "Of 100 people like you, 1 or 2 have a heart problem in the next weeks." In 898 low-risk adults with chest pain a picture aid raised knowledge, cut observation stays from 52% to 37%, and caused no cardiac events.', ['choice']),
    F('Thinking errors and what they cost', 'About 5.7% of US emergency visits end with a wrong diagnosis, most often traced to bedside judgment; stroke, heart attack, aortic disease, spinal cord injury and clots lead the harm. Common traps: anchoring, premature closure, framing, diagnosis momentum, availability, search satisfied. Studies tie bias to error in 36.5 to 77% of test cases, but most are of low quality, and no single fix is proven.', ['ahrq', 'croskerry', 'saposnik']),
  ],
  traps: [
    'Ordering a test "to be safe" when neither result would change the plan.',
    'Reading a positive screening rule as a diagnosis.',
    'Stopping at a negative test when the pretest chance was high.',
    'Using a head injury rule in someone with no blackout, amnesia or confusion.',
    'Trusting 100% sensitivity from 25 cases.',
    'Keeping the first label after new facts do not fit it.',
  ],
};
const testsQ: Question[] = [
  Q('test-thresholds', 1, 'You judge the chance of a disease to be 50%. The test has sensitivity 90% and specificity 90%. It comes back negative. What is the chance now?', ['1%', '10%', '25%', '45%'], 1, 'LR- is 0.1 / 0.9 = 0.11, pretest odds are 1, so posttest odds are 0.11 and the chance is 10%. The value of 1% would need a pretest chance near 8%. Whether 10% is low enough depends on the harm of missing it.', ['lr', 'fagan']),
  Q('test-thresholds', 2, 'A 3-year-old fell from a swing, is well, and has one PECARN item (vomited once). What does the positive rule tell you?', ['He probably has a brain injury', 'He needs a CT at once', 'He is not in the very low-risk group', 'The rule cannot be used at this age'], 2, 'The rule was made to pick out children who need no CT; a positive result only means that he is not cleared. About 4 of 10 well children fail it, and under 1% of all had an important injury. Watching for a few hours is often the better next step than a scan.', ['pecarn']),
  Q('test-thresholds', 3, 'A treatment saves many lives in disease X and has almost no side effects. The test for X takes 3 hours. How does this change your thresholds?', ['Treat at a lower probability', 'Treat only when the test is positive', 'Treat at a higher probability', 'Thresholds depend on the test alone'], 0, 'With large benefit and small harm, the treatment threshold falls, so moderate suspicion is enough and the slow test should not hold you up. Waiting for proof is right for dangerous treatments. The thresholds come from benefit, harm and test quality together.', ['pauker']),
  Q('test-thresholds', 4, 'A colleague applies the Ottawa SAH rule to a man whose headache built up over two days. All items are negative. What is the problem?', ['The rule has poor sensitivity', 'The rule is only for people over 40', 'The rule needs a CT result as well', 'He is outside the group the rule was made for'], 3, 'The study took alert patients whose headache peaked within 1 hour. In anyone else its sensitivity is unknown, so a negative result says little. Within its group the sensitivity was 100% (95% CI 97.2 to 100), and age 40 or over is an item in the rule, not an entry condition.', ['sah']),
  Q('test-thresholds', 5, 'An ankle rule has sensitivity 98.5% for fractures in children, prevalence 21%. In 1,000 injured children, about how many fractures would a negative rule miss?', ['About 30', 'About 3', 'None', 'About 15'], 1, 'Of 1,000 children about 214 have a fracture, and 1.5% of 214 is 3. The answer 15 applies 1.5% to all children instead of the injured ones. None would need a sensitivity of 100%. The missed ones that were described were mostly minor.', ['ankle']),
  Q('test-thresholds', 6, 'A triage note says "back pain, wants pain pills". The night doctor writes "muscle strain" without asking about legs or bladder. Next day the patient cannot pass urine. Which error came first?', ['Base rate neglect', 'Availability', 'Framing', 'Hindsight bias'], 2, 'The wording of the note framed the visit as drug seeking and steered the questions. Availability would be a recent memorable case. The remedy is to take your own history before you accept the label, and to ask the questions that would prove it wrong.', ['croskerry']),
  Q('test-thresholds', 7, 'A well 25-year-old has a 1% chance of a disease. The test has sensitivity 95% and specificity 90%, and it is positive. Roughly how likely is the disease now?', ['95%', '90%', '50%', '9%'], 3, 'LR+ is 0.95 / 0.10 = 9.5. Odds of 0.0101 times 9.5 give 0.096, or about 9%. The answers 95% and 90% mix up sensitivity or specificity with the predictive value. At 1% pretest most positives are false, which is a reason not to test.', ['lr']),
];
const testsC = C('test-thresholds', [
  ['Testing threshold', 'The probability below which testing does more harm than good.'],
  ['Test-treatment threshold', 'The probability above which you treat without testing, because a negative result would not stop you.'],
  ['LR+', 'Sensitivity / (1 - specificity).'],
  ['LR-', '(1 - sensitivity) / specificity.'],
  ['LR 2, 5, 10 at the bedside', 'Add about 15, 30, 45 points (pretest 10 to 90%).'],
  ['Posttest odds', 'Pretest odds x likelihood ratio.'],
  ['One-way rule', 'High sensitivity, low specificity: negative spares a test; positive means only "not cleared".'],
  ['Anchoring', 'Holding on to the first impression when new facts do not fit.'],
  ['Premature closure', 'Stopping the search once one diagnosis seems good enough.'],
  ['Diagnosis momentum', 'A label gets firmer as it passes from person to person, without new evidence.'],
]);
const testsCases: CaseFile[] = [
  { id: 'case-test-thresholds-1', topic: 'test-thresholds', title: 'Just to be safe', setting: 'Community emergency department. Theo, 7 years, bumped heads at soccer 2 hours ago. His father wants a scan.', src: ['tr-pecarn', 'tr-pauker'], takeaway: 'Say the number, say what the scan costs, say what to watch for. That is a plan, not a refusal.',
    steps: [
      { prompt: 'No blackout, no vomiting, mild headache, normal exam, GCS 15. Which statement about his risk is right?', choices: [yes('Very low: about 1 in 2,000', 'Right. In the validation group 2 of 3,800 children with a negative rule had an important injury: 0.05%.'), no('Zero', 'No rule is perfect: 2 of 3,800 were missed.'), no('About 1 in 100', 'That is the rate before the rule, in all children with head injury.')] },
      { prompt: 'His father: "But a scan can\'t hurt."', choices: [no('"Children never need a CT."', 'Some do. A false rule breaks trust.'), yes('"It uses radiation, and at this risk it finds more false alarms than injuries."', 'Right. He is under the testing threshold.'), no('"The scanner is busy tonight."', 'True or not, that is no medical reason.')] },
      { prompt: 'What would move him into the testing zone?', choices: [no('A bump on the forehead', 'In the rule for 2 years and older a scalp bump is not an item.'), no('His father\'s worry alone', 'Worry deserves time and a plan. It does not raise the probability.'), yes('Getting sleepier, or a severe headache', 'Right. Change in mental status is the strongest item in the rule.')] },
      { prompt: 'How do you end the visit?', choices: [no('Discharge papers with "head injury" ticked', 'A tick box tells them nothing.'), yes('Written signs for return, who watches tonight, no sport until cleared', 'Right. Return to play is on the Head injury page.'), no('Follow-up CT in 48 hours', 'The risk falls with time. A late routine scan has no purpose.')] },
    ] },
  { id: 'case-test-thresholds-2', topic: 'test-thresholds', title: 'The label that stuck', setting: 'Evening shift change. Ms. Haile, 46, handed over as "anxiety, waiting for discharge". Third visit this week for belly and back pain.', src: ['tr-croskerry', 'tr-ahrq', 'tr-lr', 'tr-saposnik'], takeaway: 'A handed-over label is a hypothesis. Ask what does not fit, and what you would hate to miss.',
    steps: [
      { prompt: 'You have her chart and five minutes.', data: data([['Pulse', '108', 'high'], ['BP', '104/66'], ['Temp', '37.9 °C'], ['Pain', '8 of 10, wakes her at night', 'high']]), choices: [no('Sign the discharge: two colleagues agreed', 'Agreement among people who read the same note is one opinion, not three.'), yes('Take the history again, from the start', 'Right. This breaks diagnosis momentum.'), no('Give lorazepam and look again in an hour', 'That treats the label.')] },
      { prompt: 'She says: "They stopped listening when I said I was nervous." Which error is this?', choices: [yes('Framing by one word in the story', 'Right. The word nervous colored everything after it.'), no('Search satisfied', 'That is stopping after finding one abnormality. Nobody searched here.'), no('Base rate neglect', 'That is ignoring how common a disease is.')] },
      { prompt: 'You now think gallbladder or bile duct disease at about 50%. Take an LR+ of 10 for a scan that shows stones. A positive scan gives about what?', choices: [no('60%', 'An LR of 10 is a strong push: about 45 points at 50%.'), no('100%', 'No single test gives certainty.'), yes('91%', 'Right: odds 1 x 10 = 10, or 10 / 11.')] },
      { prompt: 'The scan shows stones, but her pain is worst in the back and she has 104/66. What now?', choices: [no('Stop here: stones explain the pain', 'Search satisfied. Stones are common in healthy people too.'), yes('Ask what the stones do not explain', 'Right. Lipase, repeat vital signs, and a look for infection or a vessel problem. Lipase returns at 9 times normal: pancreatitis from a stone.'), no('Send her to surgery tomorrow as an outpatient', 'Fast pulse and falling pressure do not go home.')] },
      { prompt: 'At handoff you want the next team to stay open. What do you say?', choices: [no('"Pancreatitis, all sorted."', 'That starts a new momentum.'), yes('"Likely stone pancreatitis; if she gets fever or jaundice, think blocked duct."', 'Right. Name the diagnosis, the doubt and the sign that would change your mind.'), no('"Difficult patient, third visit."', 'A label about her, no plan for her.')] },
    ] },
];

const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i * 2 + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [triage, vitals, child, tests],
  questions: [...triageQ, ...vitalsQ, ...childQ, ...testsQ],
  flashcards: [...triageC, ...vitalsC, ...childC, ...testsC],
  cases: [...triageCases, ...vitalsCases, ...childCases, ...testsCases].map(spread),
  notConfirmed: [
    'START, JumpSTART and SALT steps were read in secondary summaries; the federal pages confirm the breathing limits of 15 and 45 for children but show the flow only as pictures.',
    'The Broselow length and weight zones come from a table in a journal article. Tape editions differ, so use the zones printed on your own tape.',
    'The centile tables of the 2011 Lancet review could not be opened. The pulse and breathing tables here come from a 2015 study of 111,696 children in one Australian emergency department.',
    'The NEWS2 score bands were read on a hospital copy of the national chart; the triggers were read in the Royal College report.',
    'PECARN specificity (53.7% and 59.8%) and the ankle rule specificity (about 31%) are worked out from counts in the abstracts, not quoted.',
    'The survey on accepted miss rates was read in an article that describes it; its full table was a picture.',
    'The oximeter tool is a teaching model. The average skin tone error is from a 2022 cohort, the size of the band from an NIH page; the extra error for cold hands and movement is illustrative.',
    'The first acts for each triangle pattern are standard life support steps; the triangle papers name the patterns but not the treatments.',
  ],
};
