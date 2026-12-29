import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `fv-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `fv-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `fv-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('aap21', 'Pantell RH and others. Evaluation and management of well-appearing febrile infants 8 to 60 days old. AAP guideline. Pediatrics 2021', 2021, 'https://doi.org/10.1542/peds.2021-052228', 'abstract only; the steps were read in hospital pathways that follow it'),
  S('choc', 'CHOC Children\'s: Well-appearing febrile infants 8 to 60 days old (follows AAP 2021)', 2022, 'https://choc.org/wp-content/uploads/2022/09/2022-Final-EvaluationandManagementofWell-AppearingFebrileInfants8to60DaysOldwithReferences.pdf'),
  S('vumc22', 'Monroe Carell Jr. Children\'s Hospital at Vanderbilt: Febrile infant 22 to 28 days', 2022, 'https://www.vumc.org/childrens-quality-safety/sites/default/files/public_files/22-28%20febrile%20infant%207.22.pdf'),
  S('vumc29', 'Monroe Carell Jr. Children\'s Hospital at Vanderbilt: Febrile infant 29 to 60 days', 2022, 'https://www.vumc.org/childrens-quality-safety/sites/default/files/public_files/29-60%20febrile%20infant%207.22.pdf'),
  S('nch', 'Nationwide Children\'s Hospital: Febrile neonate 0 to 21 days', 2024, 'https://www.nationwidechildrens.org/-/media/nch/for-medical-professionals/clinical-pathways/febrile-neonate-0-21-days_clinical-pathway.pdf'),
  S('ibi', 'Performance of AAP marker strategies for invasive bacterial infection in 12,846 febrile infants', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12409484'),
  S('pecarn19', 'Kuppermann N and others. A clinical prediction rule for febrile infants 60 days and younger (PECARN). JAMA Pediatr 2019', 2019, 'https://pubmed.ncbi.nlm.nih.gov/30776077/', 'abstract only'),
  S('pecarn26', 'Prediction of bacteremia and bacterial meningitis among febrile infants aged 28 days or younger. JAMA 2026', 2026, 'https://pubmed.ncbi.nlm.nih.gov/41359314/', 'abstract only'),
  S('pecarnnews', 'PECARN: Routine lumbar punctures for the febrile infant 28 days and younger', 2026, 'https://pecarn.org/pecarn_news/the-end-of-routine-lumbar-punctures-for-the-febrile-infant-28-days-and-younger/'),
  S('hsv', 'Cruz AT and others. Herpes simplex virus infection in infants undergoing meningitis evaluation. Pediatrics 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5810597', 'abstract only'),
  S('hsvscore', 'Cruz AT and others. Predictors of invasive herpes simplex virus infection in young infants. Pediatrics 2021', 2021, 'https://doi.org/10.1542/peds.2021-050052', 'abstract only'),
  S('rsv', 'Levine DA and others. Serious bacterial infection in young febrile infants with RSV. Pediatrics 2004', 2004, 'https://doi.org/10.1542/peds.113.6.1728', 'abstract only'),
  S('virus', 'Respiratory viral testing and bacterial infection in febrile infants 1 to 90 days old. Pediatrics 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5810600'),
  S('mercy', 'Children\'s Mercy Kansas City: Febrile infant, antibacterial and HSV therapy', 2024, 'https://www.childrensmercy.org/health-care-providers/evidence-based-practice/cpgs-cpms-and-eras-pathways/febrile-infant-without-an-evident-source-of-infection-clinical-practice-guideline/antibacterial-therapy-and-empiric-hsv-therapy/'),
  S('chop', 'Children\'s Hospital of Philadelphia: Febrile infant antimicrobials, dosing and rationale', 2024, 'https://www.chop.edu/clinical-pathway/febrile-infant-antimicrobials-recommendations-dosing-and-rationale'),
  S('ctx', 'DailyMed: Ceftriaxone for injection, label', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=53df951b-2eee-44b1-bae2-df7ed85bc0ed'),
  S('acv', 'DailyMed: Acyclovir injection, label', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=69a98000-adef-4323-89a7-09e035a257d4'),
  S('uti', 'American Family Physician: Urinary tract infections in young children and infants', 2020, 'https://aafp.org/pubs/afp/issues/2020/0901/p278.pdf'),
  S('nice143', 'NICE NG143: Fever in under 5s', 2021, 'https://www.nice.org.uk/guidance/ng143/chapter/Recommendations'),
  S('ob', 'Wilkinson M and others. Occult bacteremia in children 3 to 36 months in the pneumococcal vaccine era. Acad Emerg Med 2009', 2009, 'https://pubmed.ncbi.nlm.nih.gov/19133844/', 'abstract only'),
  S('choa', 'Children\'s Healthcare of Atlanta: Acetaminophen and ibuprofen dose chart', 2024, 'https://www.choa.org/-/media/Files/Childrens/teaching-sheets/acetaminophen-and-ibuprofen-dose-chart.pdf'),
  S('umich', 'Michigan Medicine: Fever management and dosing', 2023, 'https://www.med.umich.edu/1libr/Pediatrics/FeverManagementANDdosing.pdf'),
  S('akh', 'AboutKidsHealth (SickKids): How to give acetaminophen and ibuprofen for fever', 2024, 'https://aboutkidshealth.ca/how-to-give-acetaminophen-and-ibuprofen-for-fever'),
  S('kd24', 'Jone PN and others. Update on diagnosis and management of Kawasaki disease. AHA statement. Circulation 2024', 2024, 'https://kdfoundation.org/wp-content/uploads/2024/11/jone-et-al-2024-update-on-diagnosis-and-management-of-kawasaki-disease-a-scientific-statement-from-the-american-heart.pdf'),
  S('aafpkd', 'American Family Physician: Kawasaki disease and MIS-C, overview and comparison', 2021, 'https://www.aafp.org/pubs/afp/issues/2021/0900/p244.html'),
  S('misc', 'CDC: MIS-C case definition, 2023', 2023, 'https://cdc.gov/mis/hcp/case-definition-reporting/index.html'),
  S('measles', 'CDC Health Alert Network 534: Ongoing measles transmission in the United States, December 4, 2026', 2026, 'https://www.cdc.gov/han/php/notices/han00534.html'),
  S('vita', 'CDC: Measles prevention and treatment overview, May 2026', 2026, 'https://cdc.gov/measles/media/pdfs/2026/05/measles-prevention-and-treatment-overview.pdf'),
  S('malaria', 'CDC: Treatment of severe malaria', 2026, 'https://www.cdc.gov/malaria/hcp/clinical-guidance/treatment-of-severe-malaria-1.html'),
  S('malariacdc', 'CDC: Treatment of malaria, guidelines for clinicians', 2023, 'https://stacks.cdc.gov/view/cdc/131221/cdc_131221_DS1.pdf'),
  S('rmsf', 'CDC: Diagnosis and management of tickborne rickettsial diseases. MMWR 2016', 2016, 'https://www.cdc.gov/mmwr/volumes/65/rr/rr6502a1.htm'),
  S('fn23', 'Lehrnbecher T and others. Fever and neutropenia in pediatric patients: 2023 update. J Clin Oncol 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10022858'),
  S('chocfn', 'CHOC Children\'s: Oncology febrile neutropenia guideline', 2024, 'https://choc.org/wp-content/uploads/careguidelines/Oncology_Febrile_Neutropenia_Guideline_2024.pdf'),
  S('acpfn', 'ACP Internist: Neutropenic fever needs a fast response', 2025, 'https://immattersacp.org/archives/2025/09/neutropenic-fever-needs-a-fast-response.htm', 'summary of the ASCO and IDSA guideline'),
  S('scdok', 'Oklahoma: Fever management guidelines for infants and children with sickle cell disease', 2022, 'https://www.oklahoma.gov/content/dam/ok/en/health/health2/documents/fever-management-guidelines-for-infants-and-children-with-sickle-cell-disease.pdf'),
  S('nhlbi', 'NHLBI: Evidence-based management of sickle cell disease, expert panel report', 2014, 'https://internet-prod.nhlbi.nih.gov/sites/default/files/publications/56-364NFULL.pdf', 'read in part'),
  S('pcnscd', 'American Family Physician: Management of sickle cell disease', 2015, 'https://www.aafp.org/pubs/afp/issues/2015/1215/p1069.html'),
  S('aspl', 'Emergency Care BC: Fever in patients with impaired spleen function', 2024, 'https://emergencycarebc.ca/clinical_resource/clinical-summary/fever-in-patients-with-impaired-spleen-function/'),
  S('sepsis3', 'Singer M and others. Third international consensus definitions for sepsis and septic shock (Sepsis-3). JAMA 2016', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4968574/'),
  S('sofa2', 'Ranzani OT and others. Development and validation of the SOFA-2 score. JAMA 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12573119/'),
  S('sofa2msd', 'MSD Manual Professional: SOFA-2 score table', 2025, 'https://www.msdmanuals.com/professional/multimedia/table/sequential-organ-failure-assessment-sofa-2-score'),
  S('sofa2guide', 'Using the SOFA 2.0 score: a quick guide. Crit Care Sci 2025', 2025, 'https://doi.org/10.62675/2965-2774.20250395'),
  S('phoenix', 'Schlapbach LJ and others. International consensus criteria for pediatric sepsis and septic shock (Phoenix). JAMA 2024', 2024, 'https://doi.org/10.1001/jama.2024.0179'),
  S('phoenixfull', 'Phoenix criteria: PubMed record', 2024, 'https://pubmed.ncbi.nlm.nih.gov/38245889/', 'abstract'),
  S('ssc26', 'Surviving Sepsis Campaign 2026 for adults: review of the changes. Acute Crit Care 2026', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13268726/', 'summary; the guideline page refused the fetch'),
  S('sscumem', 'University of Maryland Emergency Medicine: Surviving Sepsis Campaign 2026 highlights', 2026, 'https://www.medschool.umaryland.edu/em/cme/umem-educational-pearls/?id=5041', 'summary of the executive summary'),
  S('ssc21', 'Evans L and others. Surviving Sepsis Campaign 2021, adults. Intensive Care Med 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8486643/'),
  S('sscped', 'Surviving Sepsis Campaign 2026 for children: executive summary, author copy', 2026, 'https://discovery.ucl.ac.uk/id/eprint/10224105/1/Peters_SSC%20Children%27s%20Manuscript%20EXEC%20SUM_R1%20CLEAN_28Jan2026.pdf'),
  S('seymour', 'Seymour CW and others. Time to treatment and mortality during mandated emergency care for sepsis. N Engl J Med 2017', 2017, 'https://pubmed.ncbi.nlm.nih.gov/28528569/', 'abstract only'),
  S('arise', 'ARISE FLUIDS: Vasopressors or fluids in early septic shock. N Engl J Med 2026', 2026, 'https://doi.org/10.1056/NEJMoa2516225', 'abstract only'),
  S('clovers', 'CLOVERS: Early restrictive or liberal fluid management for sepsis-induced hypotension. N Engl J Med 2023', 2023, 'https://pubmed.ncbi.nlm.nih.gov/36688507/', 'abstract only'),
  S('andromeda', 'ANDROMEDA-SHOCK-2 (2025): trial review, The Bottom Line', 2025, 'https://www.thebottomline.org.uk/blog/ebm/andromeda-shock2-personalized-hemodynamic-resuscitation/', 'trial review'),
  S('prompt', 'NIH: No difference between fluid options in pediatric sepsis (PRoMPT BOLUS, N Engl J Med 2026)', 2026, 'https://www.nih.gov/news-events/news-releases/clinical-trial-finds-no-difference-fluid-treatment-options-pediatric-sepsis', 'news release'),
  S('ucd', 'UC Davis Health: Empiric antibiotics for the sepsis bundle', 2020, 'https://health.ucdavis.edu/media-resources/antibiotic-stewardship/documents/pdfs/guidelines/sepsis_bundle.pdf'),
  S('idsasti', 'Stevens DL and others. IDSA guideline on skin and soft tissue infections. Clin Infect Dis 2014', 2014, 'https://doi.org/10.1093/cid/ciu296'),
  S('ng240', 'NICE NG240: Meningitis (bacterial) and meningococcal disease', 2024, 'https://www.nice.org.uk/guidance/ng240/chapter/Recommendations'),
  S('idsa04', 'Tunkel AR and others. IDSA guidelines for bacterial meningitis. Clin Infect Dis 2004', 2004, 'https://academic.oup.com/cid/article/39/9/1267/402080'),
  S('escmid', 'Costerus JM and others. Cranial imaging before lumbar puncture: IDSA and ESCMID criteria compared', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7286381/'),
  S('degans', 'de Gans J, van de Beek D. Dexamethasone in adults with bacterial meningitis. N Engl J Med 2002', 2002, 'https://pubmed.ncbi.nlm.nih.gov/12432041/', 'abstract only'),
  S('vdb', 'van de Beek D and others. Clinical features in adults with bacterial meningitis. N Engl J Med 2004', 2004, 'https://pubmed.ncbi.nlm.nih.gov/15509818/', 'abstract only'),
  S('kernig', 'Thomas KE and others. Kernig, Brudzinski and nuchal rigidity in adults. Clin Infect Dis 2002', 2002, 'https://pubmed.ncbi.nlm.nih.gov/12060874/', 'abstract only'),
  S('curtis', 'Curtis S and others. Clinical features suggestive of meningitis in children. Pediatrics 2010', 2010, 'https://doi.org/10.1542/peds.2010-0277', 'abstract only'),
  S('csfcells', 'Kestenbaum LA and others. CSF white cell reference values in neonates and young infants. Pediatrics 2010', 2010, 'https://pubmed.ncbi.nlm.nih.gov/20064869/', 'abstract only'),
  S('csfprot', 'Shah SS and others. CSF protein reference values in neonates and young infants. J Hosp Med 2011', 2011, 'https://pubmed.ncbi.nlm.nih.gov/20629018/', 'abstract only'),
  S('tapwbc', 'Lyons TW and others. CSF white cells in infants with a traumatic lumbar puncture. Ann Emerg Med 2017', 2017, 'https://pubmed.ncbi.nlm.nih.gov/28041826/', 'abstract only'),
  S('tapprot', 'Lyons TW and others. Correction of CSF protein in traumatic lumbar punctures. Pediatr Infect Dis J 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5607637', 'abstract only'),
  S('csfrev', 'Typical CSF findings in immunocompetent patients: review table', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10201400/'),
  S('bms', 'Nigrovic LE and others. Bacterial meningitis score validation. JAMA 2007', 2007, 'https://jamanetwork.com/journals/jama/fullarticle/204883'),
  S('cps', 'Canadian Paediatric Society: Suspected bacterial meningitis in children over 1 month', 2014, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3959975/'),
  S('msdmen', 'MSD Manual Professional: Acute bacterial meningitis', 2025, 'https://www.msdmanuals.com/professional/neurologic-disorders/meningitis/acute-bacterial-meningitis'),
  S('vanco', 'Rybak MJ and others. Therapeutic monitoring of vancomycin: consensus guideline. Am J Health Syst Pharm 2020', 2020, 'https://doi.org/10.1093/ajhp/zxaa036', 'summary'),
  S('iec', 'Venkatesan A and others. International Encephalitis Consortium: case definitions and priorities. Clin Infect Dis 2013', 2013, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3783060/'),
  S('tbster', 'Prasad K and others. Corticosteroids for tuberculous meningitis. Cochrane 2016', 2016, 'https://pubmed.ncbi.nlm.nih.gov/27121755/', 'abstract only'),
  S('contacts', 'CDC surveillance manual: Meningococcal disease, chemoprophylaxis', 2025, 'https://www.cdc.gov/surv-manual/php/table-of-contents/chapter-8-meningococcal-disease.html'),
  S('cipro', 'CDC MMWR 2024: Meningococcal prophylaxis in areas with ciprofloxacin resistance', 2024, 'https://www.cdc.gov/mmwr/volumes/73/wr/mm7305a2.htm'),
  S('sery', 'CDC Health Alert Network 505: Invasive serogroup Y meningococcal disease', 2024, 'https://cdc.gov/han/2024/han00505.html'),
];

/* ───────────── 1. infant-fever ───────────── */
const infant: Topic = {
  id: 'infant-fever', name: 'Fever in the first 90 days', short: 'Infant fever', pillar: 'fever', hue: 330, icon: 'Baby',
  oneLiner: 'At this age a warm forehead can be the only sign of infected blood. Age in days decides the work-up.',
  bigIdeas: [
    'Count the days. The plan changes at 22, 29 and 61 days of life.',
    'Looking well helps after 28 days and hardly at all before 22.',
    'Urine is the most common bacterial source; blood and spinal fluid are rare but dangerous.',
    'Markers sort the middle group: procalcitonin, neutrophils, CRP and the height of the fever.',
    'Think of herpes in the first month whenever there is a seizure, a vesicle, low platelets or a sick look.',
    'A positive virus test lowers the risk. It never replaces the urine test.',
  ],
  tools: ['infant-path', 'infant-desk', 'infant-doses'],
  facts: [
    F('The words', '- Fever: 38.0 °C (100.4 °F) or more by rectum. A true reading at home counts, even if the baby is cool now.\n- Serious bacterial infection (SBI): urine, blood or spinal fluid grows a bacterium.\n- Invasive bacterial infection (IBI): bacteremia (bacteria in blood) or bacterial meningitis. The part that kills.\n- Inflammatory markers: blood tests that rise with bacterial invasion.\n- ANC: absolute neutrophil count.\n- Term: born at 37 weeks or later.', ['aap21', 'pecarn19', 'choc']),
    F('Why so young, so worried', 'Newborn neutrophils and antibodies are few and slow, and the blood-brain barrier lets bacteria through. The germs come from birth and the gut: E. coli and group B streptococcus lead; Listeria is now very rare.', ['chop', 'pecarn19']),
    F('How often it is bacterial', 'In 1,821 febrile infants up to 60 days: any SBI 9.3%, urine 8.3%, blood 1.4%, meningitis 0.5%.\nIBI by age, from 12,846 infants:\n- 8 to 21 days: 5.0%\n- 22 to 28 days: 3.7%\n- 29 to 60 days: 1.6%', ['pecarn19', 'ibi']),
    F('Who the AAP guideline covers', 'Term, well-looking, 8 to 60 days old, fever in the last 24 hours, no focus.\n- Outside: preterm, ill, skin, bone or joint infection, clear bronchiolitis, immune disease, devices, newborn surgery or infection, vaccines within 48 hours, and infants under 2 weeks whose mother had fever or antibiotics at birth.\n- A cold, loose stools or a red eardrum do not take an infant out.', ['aap21', 'choc']),
    F('8 to 21 days: everything', 'Urine, blood culture, spinal fluid, antibiotics by vein, hospital. Markers are optional, because normal ones change nothing. Under 8 days hospitals do the same.', ['aap21', 'choc', 'nch']),
    F('22 to 28 days: markers first', '- Always urine, blood culture and markers.\n- Any marker raised: spinal tap. All normal: the tap is a choice made with the parents.\n- Home is possible only with normal markers, urine and spinal fluid, one dose of ceftriaxone, a phone, a ride and a visit within 24 hours. Without a tap, watch in hospital.', ['choc', 'vumc22']),
    F('29 to 60 days: most go home', '- Markers and urine normal: no tap, no antibiotic, home, recheck in 24 to 36 hours.\n- Urine positive, markers normal: oral antibiotic, no tap, home, recheck within 12 to 24 hours.\n- Any marker raised: ceftriaxone; discuss the tap; hospital or closely watched home.\n- Spinal fluid abnormal: meningitis doses, hospital.', ['choc', 'vumc29']),
    F('What counts as raised', '- Procalcitonin above 0.5 ng/mL\n- CRP above 20 mg/L\n- ANC above 4,000/µL with procalcitonin, above 5,200 without it\n- Temperature above 38.5 °C (101.3 °F)\nAt 22 to 60 days, procalcitonin plus ANC found 94.9% of IBI with 63.2% specificity. Without procalcitonin, specificity fell to 37.5%: more taps and more admissions. Some hospitals use a stricter procalcitonin of 0.3.', ['choc', 'ibi', 'vumc29'], { varies: true }),
    F('2026: a rule for the first month', 'Updated PECARN rule: urine negative, procalcitonin 0.5 or less, ANC 4,000 or less. In 1,537 infants up to 28 days, 41% were low risk; sensitivity for IBI was 94.2% (95% CI 85.6 to 97.8%). It missed no meningitis (0 of 33 in all cohorts), but 5 bacteremias, all at 8 to 21 days. Use it to discuss the tap, not to send a 10-day-old home. The AAP steps are unchanged so far.', ['pecarn26', 'pecarnnews'], { updated: 'Updated 2026', varies: true }),
    F('Urine done right', 'Catheter or suprapubic sample, tested and cultured. Under 60 days, white cells, leukocyte esterase or nitrite find 94% (specificity 91%). A UTI needs white cells plus growth: at least 50,000 CFU/mL by catheter (AAP). A bag culture is falsely positive in 88 to 99%: use a bag only to rule out.', ['uti']),
    F('Herpes: rare, early, deadly', 'HSV was found in 0.42% of 26,533 young infants who had spinal fluid taken; 80% were under 29 days, median 14 days.\n- Look for: vesicles, seizure, ill look, low platelets, raised ALT, cells in spinal fluid with no germ, temperature too high or too low, preterm birth. Most mothers report no herpes.\n- Send: swabs of eye, mouth, nose and anus, any vesicle, blood PCR, spinal fluid PCR, ALT.\n- Start acyclovir 20 mg/kg IV every 8 hours, over 1 hour, with fluids. Do not wait for the PCR.', ['hsv', 'hsvscore', 'choc', 'acv']),
    F('Drugs and doses', 'No sign of meningitis:\n- 0 to 21 days: ampicillin 50 mg/kg every 8 h plus ceftazidime 50 mg/kg every 8 h (every 12 h in week 1) or gentamicin 4 mg/kg once a day.\n- 22 to 60 days: ceftriaxone 50 mg/kg once a day.\nMeningitis possible:\n- 0 to 7 days: ampicillin 100 mg/kg every 8 h; 8 to 28 days: 75 mg/kg every 6 h; plus ceftazidime.\n- 29 to 60 days: ceftriaxone 50 mg/kg every 12 h plus vancomycin 15 mg/kg every 6 h.\nNo ceftriaxone with jaundice, or with calcium in the drip up to 28 days.\nBy mouth after 28 days, urine only: cephalexin 50 to 100 mg/kg/day in 4 doses, or cefixime 8 mg/kg once a day.', ['mercy', 'chop', 'choc', 'ctx'], { varies: true }),
    F('A virus on the swab', 'RSV-positive infants still had SBI in 7.0% (12.5% without RSV); mostly urine, 5.4 against 10.1%. None of 251 had meningitis. Test the urine anyway. Rhinovirus lowers the risk little. Under 29 days a virus does not change the plan. For wheeze and work of breathing see [[child-breathing]].', ['rsv', 'virus', 'vumc22']),
    F('61 to 90 days, and stopping', '- No US guideline covers 61 to 90 days. Test the urine; add blood tests by looks, height of fever and missed vaccines.\n- UK practice (NICE): every infant under 3 months gets blood count, CRP, blood culture and urine; antibiotics under 1 month, or if ill, or white cells under 5 or above 15 x 10⁹/L.\n- Stop antibiotics at 24 to 36 hours if cultures are clean, HSV PCR is negative when sent, and the baby is well.', ['nice143', 'vumc29'], { varies: true }),
  ],
  traps: [
    'Sending home a 15-day-old because the baby smiles, feeds and has normal markers.',
    'Taking a cool forehead in the ED as proof that the fever at home was not real.',
    'Skipping the urine because the RSV swab is positive.',
    'Giving ceftriaxone to a jaundiced newborn or with calcium in the drip.',
    'Using the ANC cut of 4,000 when there is no procalcitonin (it is 5,200 then).',
    'Waiting for a history of maternal herpes before starting acyclovir.',
  ],
};
const infantQ: Question[] = [
  Q('infant-fever', 1, 'A term girl, 16 days old, has a rectal temperature of 38.2 °C. She feeds well and looks pink and calm. Urine is clean, procalcitonin 0.2 ng/mL, neutrophils 2,900/µL. What is the right plan?', ['Home with a visit tomorrow', 'One dose of ceftriaxone, then home', 'Spinal tap, IV antibiotics, admit', 'Observe 6 hours, home if still well'], 2, 'At 8 to 21 days every febrile infant gets spinal fluid, antibiotics and a bed, whatever the markers show. The 2026 PECARN data support the reason: the 5 bacteremias missed by normal markers were all in this age band. Ceftriaxone then home is a path for 22 to 28 days after a normal tap.', ['aap21', 'choc', 'pecarnnews']),
  Q('infant-fever', 2, 'A 42-day-old boy, uncircumcised and well, has 38.4 °C. Catheter urine shows white cells and nitrite. Procalcitonin 0.3, neutrophils 3,400, CRP 9 mg/L. What next?', ['Oral cephalexin, home, seen tomorrow', 'Spinal tap, then ceftriaxone', 'Admit for 48 hours of IV treatment', 'Wait for the culture without treatment'], 0, 'After 28 days a positive urine with normal markers is treated by mouth at home, with a recheck within 24 hours. The urine alone does not raise the meningitis risk enough for a tap. Waiting for the culture leaves a kidney infection untreated.', ['choc', 'vumc29']),
  Q('infant-fever', 3, 'Your hospital has no procalcitonin. A well 35-day-old with 38.3 °C has a clean urine, CRP 12 mg/L and neutrophils 4,700/µL. How do you read the neutrophils?', ['Raised, because the cut is 4,000', 'Normal: the cut is 5,200 here', 'Unhelpful at this age, so ignore the result', 'Raised, so a spinal tap is now required tonight'], 1, 'The AAP cut is 4,000 when procalcitonin is measured and 5,200 when it is not. With CRP at 12 and temperature under 38.6 °C, no marker is raised, so this infant needs no tap. Using 4,000 here would treat a normal result as a warning.', ['ibi', 'choc']),
  Q('infant-fever', 4, 'A 12-day-old has fever, one twitching arm at home, platelets 88 K/µL and ALT 190 U/L. The mother has never had herpes that she knows of. What must be added to ampicillin and ceftazidime?', ['Vancomycin 15 mg/kg', 'Acyclovir 20 mg/kg every 8 h', 'Acyclovir 10 mg/kg every 8 h', 'Fluconazole 12 mg/kg', 'Nothing until the PCR is back'], 1, 'Age under 14 days, seizure and low platelets are the strongest clues to invasive HSV, and most mothers give no history. The newborn dose is 20 mg/kg; 10 mg/kg is the dose from 12 years. Waiting for the PCR costs brain.', ['hsvscore', 'hsv', 'acv']),
  Q('infant-fever', 5, 'A 50-day-old with a runny nose, RSV positive, no wheeze, has 38.7 °C and looks well. Which test should not be left out?', ['Chest film', 'Spinal tap', 'Stool culture', 'Catheter urine', 'Sinus film'], 3, 'RSV-positive infants still had a urinary infection in 5.4%. None of 251 in the same study had bacterial meningitis, so a routine tap is not the answer. A film without lung signs adds nothing.', ['rsv', 'vumc29']),
  Q('infant-fever', 6, 'A jaundiced 20-day-old needs treatment for possible meningitis. Which pair fits?', ['Ceftriaxone and vancomycin', 'Ceftriaxone and ampicillin', 'Gentamicin alone, once a day', 'Ampicillin and ceftazidime'], 3, 'Ampicillin covers group B streptococcus and Listeria, and ceftazidime covers E. coli in spinal fluid. Ceftriaxone pushes bilirubin off albumin and is barred in jaundiced newborns. Gentamicin alone enters spinal fluid poorly and misses group B streptococcus.', ['mercy', 'chop', 'ctx']),
  Q('infant-fever', 7, 'A well 25-day-old has normal urine and markers. The parents decline a spinal tap. What fits the guideline?', ['Ceftriaxone and home tonight, visit tomorrow', 'Watch in hospital, antibiotics optional', 'Home without treatment, visit in 3 days', 'Spinal tap against the wish of the parents'], 1, 'At 22 to 28 days with normal markers the tap is a shared decision, but home needs normal spinal fluid. Without it the infant is watched in hospital, with or without antibiotics. Ceftriaxone without a tap can blur a later one.', ['vumc22', 'choc']),
];
const infantC = C('infant-fever', [
  ['Fever in an infant under 3 months', '38.0 °C (100.4 °F) or more by rectum. A reliable home reading counts.'],
  ['IBI against SBI', 'IBI: bacteremia or bacterial meningitis. SBI: IBI plus urinary infection.'],
  ['Three AAP age bands', '8 to 21, 22 to 28, and 29 to 60 days.'],
  ['IBI rate by band', '5.0%, 3.7% and 1.6%.'],
  ['Raised markers (AAP)', 'Procalcitonin above 0.5 ng/mL, CRP above 20 mg/L, temperature above 38.5 °C, ANC above 4,000 (5,200 without procalcitonin).'],
  ['22 to 28 days: what allows home', 'Normal urine, markers and spinal fluid, one dose of ceftriaxone, phone and ride, recheck within 24 hours.'],
  ['29 to 60 days, all normal', 'No tap, no antibiotic, home, recheck in 24 to 36 hours.'],
  ['Acyclovir in a term newborn', '20 mg/kg IV over 1 hour every 8 hours, with fluids.'],
  ['When ceftriaxone is barred', 'Jaundiced newborn, preterm up to 41 weeks corrected, or calcium by vein up to 28 days.'],
  ['UTI in an infant', 'White cells in the urine plus 50,000 CFU/mL or more by catheter.'],
]);
const infantCases: CaseFile[] = [
  { id: 'case-infant-fever-1', topic: 'infant-fever', title: 'Seventeen days old and perfectly fine', setting: 'Community ED, 2 am. Imani, 17 days, 3.7 kg, term, medium brown skin.', src: ['fv-aap21', 'fv-choc', 'fv-mercy', 'fv-hsvscore', 'fv-tapwbc'], takeaway: 'Under 22 days the calendar outranks the smile. Full tests, antibiotics, a bed, and herpes in mind.',
    steps: [
      { prompt: 'Her father measured 38.3 °C by rectum an hour ago. Now she feeds and looks at you.', data: data([['Temp', '37.6 °C'], ['HR', '156'], ['Refill', '2 s']]), choices: [
        { text: 'No fever now, so home', feedback: 'A reliable home reading counts. Newborn fever comes and goes.' },
        { text: 'Full work-up for fever', correct: true, feedback: 'Right. 38.0 °C or more at home in the past 24 hours is a fever.' },
        { text: 'Recheck the temperature each hour and decide', feedback: 'A second normal reading would not cancel the first.' },
      ] },
      { prompt: 'Urine is clean. Procalcitonin 0.3 ng/mL, neutrophils 3,100. The resident proposes to skip the tap.', choices: [
        { text: 'Agree: markers are normal', feedback: 'That works from 22 days. At 17 days it missed bacteremia in the 2026 study.' },
        { text: 'Do the tap now', correct: true, feedback: 'Right. At 8 to 21 days markers do not remove any step.' },
        { text: 'Tap only if the blood culture turns positive', feedback: 'By then she may have had a day of untreated meningitis.' },
      ] },
      { prompt: 'The tap is bloody.', data: data([['Red cells', '22,000 /µL', 'high'], ['White cells', '41 /µL', 'high'], ['Protein', '118 mg/dL', 'high'], ['Glucose', '52 mg/dL']]), choices: [
        { text: 'Corrected to normal: stop here', feedback: '41 minus 22,000 / 877 is about 16, under the limit of 19. But correction missed a third of true meningitis in this age group.' },
        { text: 'Treat at meningitis dose until cultures are read', correct: true, feedback: 'Right. The correction calms you; it does not stop treatment in a newborn.' },
        { text: 'Repeat the tap within the hour', feedback: 'It rarely helps so soon and delays the drugs.' },
      ] },
      { prompt: 'Which drugs?', choices: [
        { text: 'Ampicillin 280 mg, ceftazidime 185 mg', correct: true, feedback: 'Right: 75 mg/kg every 6 hours and 50 mg/kg every 8 hours for 3.7 kg.' },
        { text: 'Ceftriaxone 370 mg IV once a day, home tomorrow', feedback: 'Not first choice in the first 3 weeks: bilirubin, calcium, and no cover for Listeria.' },
        { text: 'Oral amoxicillin at home', feedback: 'No oral path exists at this age.' },
      ] },
      { prompt: 'Platelets come back at 92 K/µL and ALT 160 U/L.', choices: [
        { text: 'Acyclovir 74 mg IV over 1 hour, HSV tests', correct: true, feedback: 'Right: 20 mg/kg. Swab eye, mouth, nose and anus, and send blood and spinal fluid PCR.' },
        { text: 'Bacterial sepsis explains both results, so change nothing', feedback: 'It may, but untreated newborn herpes destroys brain and liver within days.' },
        { text: 'Ask about maternal herpes, treat if yes', feedback: 'Most mothers have no known history.' },
      ] },
    ] },
  { id: 'case-infant-fever-2', topic: 'infant-fever', title: 'Five and a half weeks', setting: 'Urgent care. Hugo, 39 days, 4.6 kg, pale pink skin, uncircumcised, brother with a cold.', src: ['fv-vumc29', 'fv-choc', 'fv-uti', 'fv-rsv'], takeaway: 'After 28 days a well infant with normal markers needs a urine test, two parents who understand, and an appointment.',
    steps: [
      { prompt: '38.5 °C since last night. He sucks strongly and settles in arms. Nose swab: influenza A.', data: data([['HR', '162'], ['RR', '40'], ['SpO2', '98%']]), choices: [
        { text: 'The virus explains the fever: home', feedback: 'Infants with a virus still have urinary infections.' },
        { text: 'Urine, blood culture, procalcitonin, blood count', correct: true, feedback: 'Right. The tap can wait for the markers at this age.' },
        { text: 'All tests with a spinal tap before anything else', feedback: 'From 29 days the markers decide.' },
      ] },
      { prompt: 'The nurse offers a bag for the urine.', choices: [
        { text: 'Bag, and send it for culture', feedback: 'Bag cultures are falsely positive in 88 to 99%.' },
        { text: 'Catheter sample for microscopy and culture', correct: true, feedback: 'Right.' },
        { text: 'Skip it if the diaper smells normal', feedback: 'Smell does not decide.' },
      ] },
      { prompt: 'Results.', data: data([['Urine', '50 white cells, nitrite +', 'high'], ['Procalcitonin', '0.2 ng/mL'], ['Neutrophils', '3,600 /µL'], ['CRP', '14 mg/L']]), choices: [
        { text: 'Tap, because one test is positive', feedback: 'Urine is not a marker of meningitis when the blood markers are normal.' },
        { text: 'Cephalexin by mouth, home, visit tomorrow', correct: true, feedback: 'Right: 50 to 100 mg/kg/day in 4 doses, so about 60 to 115 mg each time.' },
        { text: 'Admit for ten days of IV treatment', feedback: 'He can drink and absorb.' },
      ] },
      { prompt: 'Which advice matters most?', choices: [
        { text: 'Come back for poor feeding, floppiness, gray color or hard waking', correct: true, feedback: 'Right, plus a fixed visit within 24 hours and a phone number that works.' },
        { text: 'Come back if the fever passes 39.5 °C', feedback: 'The height matters less than how he behaves.' },
        { text: 'Ibuprofen every 6 hours for comfort', feedback: 'Not under 6 months.' },
      ] },
    ] },
];

/* ───────────── 2. child-fever ───────────── */
const child: Topic = {
  id: 'child-fever', name: 'Fever in older children and special hosts', short: 'Child fever', pillar: 'fever', hue: 18, icon: 'Thermometer',
  oneLiner: 'Look at the child, not the thermometer. Then ask three questions: how many days, which vaccines, which host.',
  bigIdeas: [
    'Color, behavior, breathing and circulation sort febrile children better than the number.',
    'In an immunized, well child over 3 months, urine is the hidden bacterial source worth testing for.',
    'Day 5 is a line: count the Kawasaki features and start to look for pockets of infection.',
    'A host with no neutrophils or no spleen has a drug clock, not a test list.',
    'Fever after the tropics is malaria until three smears say no.',
    'Fever, cough, red eyes and a rash: mask, closed door, then the examination.',
  ],
  tools: ['fever-days', 'special-host', 'antipyretic-dose'],
  facts: [
    F('The words', '- Fever without source: a careful examination finds no cause.\n- Occult bacteremia: bacteria in the blood of a child who looks well.\n- Neutropenia: ANC under 500/µL, or under 1,000 and falling.\n- Asplenia: no spleen, or one that does not work, as in sickle cell disease.\n- MIS-C: multisystem inflammatory syndrome in children, weeks after SARS-CoV-2.\n- Antipyretic: a drug that lowers fever.', ['chocfn', 'ob', 'misc', 'aspl']),
    F('Look: the traffic light', 'NICE, under 5 years.\n- Red (act now): pale, mottled, ashen or blue; does not wake or stay awake; weak or high cry; grunting; more than 60 breaths a minute; strong indrawing; bulging soft spot; stiff neck; non-blanching rash; under 3 months with 38 °C.\n- Amber: less active, no smile, dry mouth, refill 3 seconds or more, rigors, 39 °C at 3 to 6 months, fever for 5 days, heart rate over 160 (under 1 year), 150 (1 to 2 years), 140 (2 to 5 years).\n- On dark skin look at the lips, tongue, palms, soles and inner eyelids for pallor and blue.', ['nice143']),
    F('The number itself', 'Height alone is a weak guide after 6 months, and a fall after medicine says nothing about the cause. A fast heart rate that stays after the fever settles, slow refill or odd behavior carries more weight. See [[sick-child]] and [[vital-signs]].', ['nice143']),
    F('Well, immunized, 3 to 36 months', 'After pneumococcal vaccine, 21 of 8,408 blood cultures found true bacteremia (0.25%, 95% CI 0.16 to 0.37%) and 159 grew contaminants: 7.6 false for each true. Routine blood tests stopped being useful. Without vaccines this reassurance is gone.', ['ob']),
    F('Urine and chest', '- Urine: girls under 2 years, uncircumcised boys, earlier UTI, fever over 2 days without a source. Leukocyte esterase finds 83%; nitrite 53% but is 98% specific.\n- Chest film: not for a child who goes home with mild signs of pneumonia. Fast breathing, low oxygen or one-sided signs change that; see [[pneumonia]].', ['uti', 'nice143']),
    F('Kawasaki disease', 'Inflamed medium arteries; the coronaries balloon.\n- Five features: red eyes without pus, red cracked lips or strawberry tongue, rash, swollen or red hands and feet, one neck node of 1.5 cm or more.\n- Complete: 4 features with 4 days of fever (2024; experts may call it on day 3).\n- Incomplete: 5 days with 2 or 3 features, or an infant with 7 unexplained days. CRP 3 mg/dL or more, or ESR 40 or more, leads to an echo and 6 more labs.\n- Treat within 10 days: IVIG 2 g/kg over 8 to 12 hours plus aspirin. Under 6 months, or a coronary Z score of 2.5: high risk, add a second drug.', ['kd24', 'aafpkd'], { updated: 'Updated 2024' }),
    F('MIS-C', 'Now rare. Fever, CRP 3 mg/dL or more, in hospital, with 2 of 5: heart, shock, gut, skin or lining, low platelets (under 150) or lymphocytes (under 1,000), within 60 days of SARS-CoV-2. Older than Kawasaki patients (7 to 9 years), with belly pain and a weak heart. IVIG with intensive care.', ['misc', 'aafpkd', 'kd24']),
    F('Measles is back', 'The CDC counted 6,943 US cases in 2026 by December 3, against 2,289 in 2025; 97% were unvaccinated or unknown.\n- Fever 7 to 10 days after contact, then cough, runny nose, red eyes, then a rash from the hairline down on day 2 to 4. On dark skin the rash may look purple or be felt more than seen.\n- Mask, airborne room, respirators for all staff. The air stays infectious for 2 hours.\n- Contagious from 4 days before to 4 days after the rash. Call public health; throat or nose swab for PCR.\n- Vitamin A once a day for 2 days: 50,000 IU under 6 months, 100,000 at 6 to 11 months, 200,000 from 1 year.\n- Contacts: MMR within 72 hours, or immune globulin within 6 days.', ['measles', 'vita'], { updated: 'Updated December 2026' }),
    F('No neutrophils', 'Fever is 38.3 °C once or 38.0 °C for an hour. Antibiotic within 60 minutes, far sooner if unstable.\n- Child: cefepime 50 mg/kg (max 2 g) every 8 h. Adult: 2 g every 8 h.\n- Unstable: meropenem 40 mg/kg (max 2 g) plus vancomycin 20 mg/kg.\n- Culture all lumens; chest film only with signs.\n- Low-risk patients may be treated at home if the program exists. Adults: MASCC 21 or more.', ['fn23', 'chocfn', 'acpfn'], { updated: 'Updated 2023' }),
    F('Sickle cell and asplenia', '- Sickle cell: hospitals act at 38.3 °C (101 °F); the NHLBI wrote 38.5 °C (101.3 °F). Ceftriaxone 75 mg/kg (max 2 g) within 60 minutes. Allergy: clindamycin 10 mg/kg (max 900 mg) and admit. Home after one dose only if over 12 months, well, under 40 °C, stable counts, clear chest and a sure recheck.\n- Daily penicillin (125 mg twice a day under 3 years, 250 mg from 3 to 5) does not remove the risk.\n- No spleen: ceftriaxone 50 mg/kg every 12 h (max 2 g) plus vancomycin at the door. Overwhelming infection kills 38 to 39%.', ['scdok', 'nhlbi', 'pcnscd', 'aspl'], { varies: true }),
    F('The traveler', 'Malaria: smear with parasite count now, then every 12 to 24 hours to three sets. Severe if any: coma, hemoglobin under 7 g/dL, kidney injury, acidosis, shock, lung injury, bleeding, jaundice with another sign, or 5% parasites. Artesunate 2.4 mg/kg IV at 0, 12 and 24 hours, children and adults, then an oral drug. Check for late hemolysis each week for 4 weeks. CDC hotline 770-488-7788.', ['malaria', 'malariacdc']),
    F('Ticks and purple spots', 'Rocky Mountain spotted fever starts without a rash: fewer than half have one in the first 3 days, and it may be faint on dark skin. Doxycycline 2.2 mg/kg twice a day (max 100 mg) at any age, on suspicion. Fever with purpura is meningococcal until shown otherwise: see [[meningitis]].', ['rmsf', 'ng240']),
    F('Fever medicine and going home', '- Treat distress. Acetaminophen 10 to 15 mg/kg every 4 to 6 h, at most 5 doses a day. Ibuprofen from 6 months: 5 to 10 mg/kg every 6 to 8 h, at most 4 doses; not when dry.\n- One drug at a time. Neither prevents febrile seizures ([[seizure]]).\n- Return for: hard to wake, new rash that does not blanch, a fit, fewer wet diapers, breathing trouble, fever of 5 days, or a parent who is more worried.', ['akh', 'choa', 'nice143']),
  ],
  traps: [
    'Calling the child viral because the fever fell after ibuprofen.',
    'Waiting for all five Kawasaki features in a 5-month-old.',
    'Letting a child with cough, red eyes and rash sit in the waiting room.',
    'Waiting for the neutrophil count before the antibiotic in a shivering child on chemotherapy.',
    'Clearing malaria with one negative smear, or because the family took pills.',
    'Holding doxycycline in a young child because of tooth color.',
  ],
};
const childQ: Question[] = [
  Q('child-fever', 1, 'A 14-month-old, fully immunized, has had 39.8 °C for one day. He plays between fever peaks. Examination finds nothing. He is circumcised. What is best?', ['Blood culture and CBC', 'Chest film and blood culture', 'Ceftriaxone IM and a visit tomorrow', 'Home with clear return advice'], 3, 'Occult bacteremia in immunized children is about 0.25%, and contaminants outnumber true results 7.6 to 1. A circumcised boy after one day of fever has a low risk of urinary infection. Ceftriaxone treats a disease he almost surely does not have.', ['ob', 'nice143', 'uti']),
  Q('child-fever', 2, 'A 5-month-old girl has had fever for 8 days with irritability and no other finding. CRP is 9 mg/dL. Urine shows white cells without growth. What is the next step?', ['Echocardiogram', 'A second antibiotic', 'Wait for the skin to peel', 'Spinal MRI'], 0, 'An infant with 7 or more unexplained days of fever, a raised CRP and white cells in sterile urine fits incomplete Kawasaki disease, and infants under 6 months have the highest coronary risk. Peeling comes after the window for treatment. More antibiotic treats the urine finding, not the disease.', ['kd24', 'aafpkd']),
  Q('child-fever', 3, 'A 6-year-old with leukemia, 21 kg, port in place, has 38.6 °C and shivers. Blood pressure is normal. When and what?', ['Cefepime 1,050 mg after the count returns', 'Cefepime 1,050 mg now, within the hour', 'Vancomycin 420 mg alone now', 'Oral amoxicillin-clavulanate, home'], 1, 'One antipseudomonal drug within 60 minutes is the standard; 50 mg/kg x 21 kg = 1,050 mg. The count should not hold the drug in a patient with rigors. Vancomycin is added for instability or a clear focus, not used alone.', ['fn23', 'chocfn']),
  Q('child-fever', 4, 'A 7-year-old came back from Nigeria 9 days ago. Fever, vomiting, drowsy. The first smear shows 6% parasites. What is right?', ['Oral atovaquone-proguanil', 'A second smear in 12 hours, then decide', 'IV artesunate 2.4 mg/kg now', 'IV quinidine'], 2, 'Parasites of 5% or more and reduced consciousness each mean severe malaria: artesunate at 0, 12 and 24 hours. Repeating smears is for a negative first smear. Oral drugs are not safe in a drowsy, vomiting child, and quinidine is no longer sold in the US.', ['malaria', 'malariacdc']),
  Q('child-fever', 5, 'A 3-year-old with sickle cell disease, 14 kg, has 38.6 °C and looks well. Which plan is right?', ['Blood culture, treat only if it grows', 'Acetaminophen and a clinic visit in 24 hours', 'Ceftriaxone 1,050 mg within 60 minutes', 'Oral penicillin at double dose'], 2, 'A spleen that does not work turns pneumococcal bacteremia into death within hours, and the child can look well at first. 75 mg/kg x 14 kg = 1,050 mg. Prophylactic penicillin lowers the risk but does not treat bacteremia.', ['scdok', 'nhlbi']),
  Q('child-fever', 6, 'An unvaccinated 8-year-old with brown skin has 4 days of fever, cough, red watery eyes, and today a rough rash on the face and neck. What comes first?', ['Mask and airborne room', 'Throat swab in the waiting area', 'Vitamin A by mouth', 'Echo for Kawasaki disease'], 0, 'This is measles until shown otherwise, and he infects others for 4 days before and after the rash. Isolation protects the infants in the waiting room; the swab, the call to public health and vitamin A follow behind a closed door. Cough and a rash from the head down argue against Kawasaki disease.', ['measles', 'vita']),
  Q('child-fever', 7, 'A mother asks how much children\'s ibuprofen (100 mg per 5 mL) to give her 9-year-old, 30 kg. Which answer fits the chart?', ['5 mL', '12.5 mL', '20 mL', '30 mL'], 1, 'The band for 27 to 32 kg is 250 mg, which is 12.5 mL, or 8.3 mg/kg. 5 mL would be 3.3 mg/kg, too little. 20 mL (400 mg) is an adult dose, and 30 mL is above 10 mg/kg by far.', ['choa', 'umich', 'akh']),
];
const childC = C('child-fever', [
  ['Occult bacteremia after pneumococcal vaccine', '0.25% of well children aged 3 to 36 months; 7.6 contaminants for each true result.'],
  ['Refill time that is amber (NICE)', '3 seconds or more.'],
  ['Kawasaki: complete', '4 of 5 features with 4 days of fever (AHA 2024).'],
  ['Kawasaki: treatment', 'IVIG 2 g/kg over 8 to 12 hours plus aspirin, within 10 days of the first fever.'],
  ['Incomplete Kawasaki', '5 days with 2 or 3 features, or 7 unexplained days in an infant; CRP 3 mg/dL or ESR 40 opens the echo path.'],
  ['Neutropenic fever: drug and clock', 'Cefepime 50 mg/kg (max 2 g) within 60 minutes.'],
  ['Sickle cell fever: drug and clock', 'Ceftriaxone 75 mg/kg (max 2 g) within 60 minutes at 38.3 to 38.5 °C.'],
  ['Severe malaria: drug', 'Artesunate 2.4 mg/kg IV at 0, 12 and 24 hours.'],
  ['Measles: when contagious', 'From 4 days before to 4 days after the rash starts; the room for 2 hours.'],
  ['Ibuprofen: youngest age and dose', '6 months; 5 to 10 mg/kg every 6 to 8 hours, at most 4 doses a day.'],
]);
const childCases: CaseFile[] = [
  { id: 'case-child-fever-1', topic: 'child-fever', title: 'Day five', setting: 'Children\'s ED. Zuri, 2 years 8 months, 13 kg, dark brown skin. Two urgent care visits, one antibiotic.', src: ['fv-kd24', 'fv-aafpkd', 'fv-measles'], takeaway: 'Count the days and the features at every visit, including the ones that have faded. Treat before day 10.',
    steps: [
      { prompt: 'Fever for 5 days. She cries when touched. Eyes were red two days ago, now nearly clear. Lips are cracked.', data: data([['Temp', '39.4 °C', 'high'], ['HR', '158', 'high'], ['Refill', '2 s']]), choices: [
        { text: 'Red eyes are gone, so do not count them', feedback: 'Features come and go. A feature seen earlier counts.' },
        { text: 'Search for the other features', correct: true, feedback: 'Right. On dark skin look for a rough, fine rash in the groin, swollen backs of hands, and a neck node.' },
        { text: 'Change the antibiotic', feedback: 'The first one failed because this is not bacterial.' },
      ] },
      { prompt: 'You find puffy hands and feet, a faint bumpy rash in the diaper area and a 2 cm neck node.', choices: [
        { text: 'Incomplete: wait for day 7', feedback: 'Eyes, lips, hands, rash and node: she has all five.' },
        { text: 'Complete Kawasaki disease', correct: true, feedback: 'Right. Four features with four days are enough since 2024.' },
        { text: 'Measles', feedback: 'No cough or runny nose, and the rash is in the groin, not from the hairline.' },
      ] },
      { prompt: 'The echo technician is free tomorrow afternoon.', choices: [
        { text: 'Wait for the echo, then decide', feedback: 'A normal echo would not change the treatment today.' },
        { text: 'Admit and start IVIG 26 g now', correct: true, feedback: 'Right: 2 g/kg over 8 to 12 hours. The echo should not delay it.' },
        { text: 'Aspirin alone until the echo', feedback: 'Aspirin does not protect the coronaries.' },
      ] },
      { prompt: 'Echo: left anterior descending artery Z score 2.8.', choices: [
        { text: 'High risk: add a second drug', correct: true, feedback: 'Right. A Z score of 2.5 or more at diagnosis supports adding a steroid or infliximab.' },
        { text: 'Mild finding: home as soon as the infusion ends', feedback: 'She needs monitoring for 36 hours for returning fever and for heart function.' },
        { text: 'Second dose of IVIG at once', feedback: 'Intensify with another class first; repeat IVIG is for fever that returns.' },
      ] },
      { prompt: 'Her parents ask about vaccines and aspirin.', choices: [
        { text: 'Flu vaccine yes, live vaccines later', correct: true, feedback: 'Right. IVIG blunts live vaccines such as MMR for months, and influenza with aspirin risks Reye syndrome.' },
        { text: 'No vaccines for a year', feedback: 'Inactivated vaccines go on as planned.' },
        { text: 'All vaccines today', feedback: 'MMR would not take.' },
      ] },
    ] },
  { id: 'case-child-fever-2', topic: 'child-fever', title: 'He only has a fever', setting: 'Triage. Malik, 4 years, 16 kg, sickle cell anemia (HbSS), dark brown skin. Mother has the hospital card in her hand.', src: ['fv-scdok', 'fv-nhlbi', 'fv-pcnscd', 'fv-ssc26', 'fv-sscped'], takeaway: 'In sickle cell disease fever is a drug order. The child who jokes at 6 pm can be in shock at 9.',
    steps: [
      { prompt: '38.8 °C since noon. He jokes with the nurse. The waiting time is 3 hours.', choices: [
        { text: 'Waiting room, since he looks well', feedback: 'Looking well does not count in a host without a spleen.' },
        { text: 'Straight to a room', correct: true, feedback: 'Right. The clock of 60 minutes started at triage.' },
        { text: 'Give acetaminophen and recheck in an hour', feedback: 'A lower number would hide the alarm and cure nothing.' },
      ] },
      { prompt: 'Blood culture, CBC and reticulocytes are drawn. The laboratory needs 50 minutes.', choices: [
        { text: 'Ceftriaxone 1,200 mg IV now', correct: true, feedback: 'Right: 75 mg/kg, under the 2 g cap. Results do not hold the drug.' },
        { text: 'Wait for the white cell count', feedback: 'It cannot rule out bacteremia.' },
        { text: 'Oral penicillin, since he takes it daily', feedback: 'Prophylaxis is not treatment, and doses are missed.' },
      ] },
      { prompt: 'He has started to cough. SpO2 91%, last visit 98%.', data: data([['RR', '44', 'high'], ['SpO2', '91%', 'low']]), choices: [
        { text: 'Bronchiolitis: nose care and home', feedback: 'Low oxygen with fever in this host is something else.' },
        { text: 'Chest film for acute chest syndrome', correct: true, feedback: 'Right. A new shadow with fever or chest signs: oxygen, antibiotics with atypical cover, hematology, admission.' },
        { text: 'Albuterol, then discharge', feedback: 'It may help wheeze but does not treat a chest syndrome.' },
      ] },
      { prompt: 'Which finding would also bar discharge, even with a clear film?', choices: [
        { text: 'Hemoglobin 2 g/dL or more below his usual', correct: true, feedback: 'Right. Think of blood trapped in the spleen or of a stopped marrow (parvovirus).' },
        { text: 'Yellow eyes, as his mother sees on every visit', feedback: 'Steady hemolysis is his normal state.' },
        { text: 'Reticulocytes of 9%', feedback: 'His marrow works. That is reassuring.' },
      ] },
    ] },
];

/* ───────────── 3. sepsis ───────────── */
const sepsis: Topic = {
  id: 'sepsis', name: 'Sepsis and septic shock', short: 'Sepsis', pillar: 'fever', hue: 0, icon: 'Droplets',
  oneLiner: 'Infection plus failing organs. Culture, antibiotic, fluid you watch, a pressor early, and someone to drain the source.',
  bigIdeas: [
    'Sepsis is organ failure from infection. Fever and a high white count alone are only infection.',
    'In shock the antibiotic goes in within one hour. Without shock you have up to three hours to find out.',
    'Fluid is a drug: a dose, a check, then the next dose. Too much drowns the lung.',
    'A pressor may start in a good arm vein. Nobody needs to wait for a central line.',
    'Skin tells the truth: refill time and mottling follow blood flow better than one pressure.',
    'Ask in the first hour: is there pus, a stone, dead tissue or a line that must come out?',
  ],
  tools: ['sepsis-run', 'source-hunt', 'phoenix-lab', 'sofa2-lab'],
  facts: [
    F('The words, adults', '- Sepsis (Sepsis-3, 2016): life-threatening organ dysfunction from a dysregulated response to infection; a rise of 2 or more SOFA points. About 10% die.\n- Septic shock: after adequate fluid, a pressor is needed to hold a mean pressure of 65 AND lactate is above 2 mmol/L (18 mg/dL). More than 40% die.\n- SOFA: Sequential Organ Failure Assessment, six organs, 0 to 24.\n- MAP: mean arterial pressure. Refill: seconds until a pressed spot of skin turns back.\n- Severe sepsis: an old class, dropped in 2016. Do not chart it as a diagnosis.', ['sepsis3', 'phoenixfull']),
    F('The words, children', 'Phoenix criteria (2024), under 18 years, not newborns still in their birth stay.\n- Sepsis: suspected infection plus 2 or more Phoenix points across lungs (3), circulation (6), clotting (2) and brain (2).\n- Septic shock: sepsis with at least 1 circulation point: low mean pressure for age, lactate 5 or more, or a vasoactive drug.\n- Death: 7.1% with sepsis in high-resource and 28.5% in low-resource hospitals.\n- Points name failure; they come too late to be the alarm.', ['phoenix', 'phoenixfull'], { updated: 'Updated 2024' }),
    F('What goes wrong', 'Germ products set off white cells and vessel walls together. Vessels relax, capillaries leak, small clots form, the heart weakens and cells cannot use oxygen. Pressure falls and tissue starves at the same time, so lactate climbs.', ['sepsis3']),
    F('SOFA-2', 'New cuts from 3.34 million intensive care stays (JAMA 2025).\n- Norepinephrine up to 0.2 mcg/kg/min is 2 points, up to 0.4 is 3, above is 4; a second drug adds one.\n- PaO2/FiO2 steps at 300, 225, 150 and 75; high flow counts as support.\n- Platelets 150, 100, 80, 50. Dialysis is 4. A drug for delirium is 1.\n- It predicts death a little better (AUROC 0.79 against 0.77). The sepsis definition has not moved to it yet: authors advise scoring both for now.', ['sofa2', 'sofa2msd', 'sofa2guide'], { updated: 'Updated 2025', varies: true }),
    F('Finding it early', '- Adults: use NEWS, NEWS2, MEWS or SIRS to screen. qSOFA (22 breaths, systolic 100 or less, new confusion) misses too many to stand alone.\n- Children: evidence is too thin to advise for or against screening tools (2026). A parent who says "this is different", mottling, refill over 2 seconds, sleepiness and a rate out of proportion to fever count.\n- Old people may have no fever, only confusion or a fall. Beta blockers hide the fast heart.', ['ssc21', 'ssc26', 'sscped'], { updated: 'Updated 2026' }),
    F('Hour one', '1. Oxygen, two lines (bone needle if a child has no vein in minutes).\n2. Blood cultures before antibiotics if that costs no real delay; lactate; glucose.\n3. Antibiotic aimed at the likely source.\n4. Fluid bolus with a check after each.\n5. Pressor if pressure stays low.\n6. Call for source control.\nShock and its types: [[shock]].', ['ssc26', 'sscped']),
    F('Antibiotic clock', '- Shock possible, or sepsis probable: at once, within 1 hour (adults, strong). Children in shock: within 1 hour (strong).\n- Possible sepsis without shock: a quick work-up, then within 3 hours if infection still looks likely.\n- In 49,331 patients each hour of delay raised the odds of death by 4% (OR 1.04, 95% CI 1.03 to 1.06). Speed of the first bolus made no difference (1.01, 0.99 to 1.02).\n- Do not use procalcitonin to decide whether to start.', ['ssc26', 'sscped', 'seymour', 'ssc21'], { updated: 'Updated 2026' }),
    F('First drugs by source, adults', 'One US hospital; adjust to local resistance and past cultures.\n- Lung: ceftriaxone 2 g plus azithromycin 500 mg.\n- Urine: ceftriaxone 2 g.\n- Belly: ceftriaxone 2 g plus metronidazole 500 mg.\n- After hospital care: cefepime 2 g or piperacillin-tazobactam 4.5 g, plus vancomycin for MRSA risk.\n- Dying tissue: add clindamycin and call the surgeon; Derm Master covers it.\n- SSC 2026: no anaerobic cover unless the source calls for it.', ['ucd', 'sscumem', 'idsasti'], { varies: true }),
    F('Fluid, adults', 'SSC 2026 suggests at least 30 mL/kg of crystalloid in the first 3 hours for shock or low flow (conditional). Use adjusted weight above a BMI of 30. Balanced fluid rather than saline, except with brain injury.\n- CLOVERS (1,563 patients): 2.1 L less fluid with earlier pressors, death 14.0 against 14.9% (difference -0.9 points, 95% CI -4.4 to 2.6).\n- ARISE FLUIDS (1,000 patients, 2026): 76 days alive and out of hospital in both groups; lung edema 5.0% with more fluid, 0.6% with less.\n- So: give 500 mL, look, repeat. Heart failure or dialysis changes the size of the step, not the need to act.', ['ssc26', 'sscumem', 'clovers', 'arise'], { updated: 'Updated 2026', varies: true }),
    F('Fluid, children', '- With intensive care near: boluses of 10 to 20 mL/kg, up to 40 to 60 mL/kg in the first hour, checked after each.\n- Stop for crackles, a growing liver, falling oxygen, or when the shock is over.\n- Without intensive care and without low pressure: no bolus (strong). With low pressure: up to 40 mL/kg.\n- Balanced fluid or saline: over 9,000 children in PRoMPT BOLUS (2026) had the same death and kidney outcomes.', ['sscped', 'prompt'], { updated: 'Updated 2026', varies: true }),
    F('Pressors and targets', '- Adults: norepinephrine, then vasopressin, then epinephrine. MAP 65; from age 65, 60 to 65 is enough.\n- Children: epinephrine or norepinephrine, no preference in 2026, both before dopamine. A common start is 0.05 mcg/kg/min. No proven pressure target.\n- Both: start in a vein at or above the elbow crease if there is no central line. Watch the skin.\n- Cold shock (cool, slow refill, narrow pulse pressure) points to a weak pump; warm shock (flushed, fast refill, wide pulse pressure) to open vessels. Skin signs mislead: put a probe on the heart.', ['ssc26', 'sscumem', 'sscped'], { updated: 'Updated 2026' }),
    F('Refill and lactate', 'Press the breastbone or finger pad, release, count; 3 seconds or less is the usual goal. ANDROMEDA-SHOCK-2 (2025) steered by refill and won on a combined ranking of death, support days and stay (win ratio 1.16, 95% CI 1.02 to 1.33); death itself was equal, 26.5 against 26.6%. SSC 2026 suggests refill beside other signs. A lactate that fails to fall means: look for the undrained source, dead bowel, or a weak heart.', ['andromeda', 'ssc26']),
    F('Steroids', '- Adults: hydrocortisone 200 mg a day (50 mg every 6 h) when norepinephrine or epinephrine stays at 0.25 mcg/kg/min or more for 4 hours.\n- Children: suggested against once fluid and pressors have worked; no clear evidence when they have not. Give stress doses at once for known or likely adrenal failure.', ['ssc26', 'sscped']),
    F('Look-alikes and where they go', '- Mimics: anaphylaxis, bleeding, dry DKA, adrenal crisis, heart muscle failure, pancreatitis, heat stroke, salicylate, pulmonary embolism (Cardio Master covers it), and in a newborn a closing ductus.\n- Pressor, rising lactate or oxygen need: intensive care. Children: call the children\'s hospital early, not after the third bolus.\n- Home is for infection without organ failure, with a plan for the next day. Handoff: source, time and name of the antibiotic, fluid in mL/kg, cultures pending.', ['ssc26', 'sscped']),
  ],
  traps: [
    'Calling a patient "septic shock" before any fluid and with no pressor.',
    'Using a normal qSOFA to send someone home.',
    'Pouring 30 mL/kg into a patient with crackles without looking after each step.',
    'Waiting for a central line while the pressure stays at 48.',
    'Treating the number on the lactate and missing the blocked kidney.',
    'Trusting a normal pressure in a mottled child: it falls last.',
  ],
};
const sepsisQ: Question[] = [
  Q('sepsis', 1, 'A 66-year-old with pneumonia has pressure 84/46 on arrival, lactate 3.4 mmol/L, and has received nothing yet. Which label is correct now?', ['Severe sepsis, by the lactate level', 'Septic shock, by the low pressure', 'Suspected sepsis with low pressure', 'SIRS, since no organism has grown yet'], 2, 'Septic shock needs a pressor to hold a mean pressure of 65 and a lactate above 2 after adequate fluid; he has had neither. Severe sepsis was dropped in 2016. The label does not change the speed: he still needs an antibiotic within the hour.', ['sepsis3', 'ssc26']),
  Q('sepsis', 2, 'A 5-year-old with pneumonia on high-flow oxygen has SpO2/FiO2 240 and a lactate of 5.6 mmol/L. Mean pressure is 58, platelets 210, INR 1.1, GCS 15. What does Phoenix say?', ['No sepsis', 'Sepsis without shock', 'Septic shock', 'Cannot be scored without a blood gas'], 2, 'Lungs score 1 (ratio under 292 with support) and circulation 1 (lactate 5 to 10.9): total 2 is sepsis, and a circulation point makes it shock even with a normal pressure. SpO2 may replace the blood gas when it is 97% or less.', ['phoenix']),
  Q('sepsis', 3, 'A 74-year-old woman, 60 kg, with a kidney infection has had 1.5 L of balanced fluid. Pressure is 78/40 (mean 53), refill 5 seconds, new crackles at both bases. No central line. What next?', ['Another liter of balanced fluid over 30 minutes', 'Norepinephrine through an elbow vein', 'Dopamine through a vein in the hand', 'Fluid at 125 mL/h until a central line is in'], 1, 'Crackles after 25 mL/kg mean that more fluid buys lung water. SSC 2026 suggests starting a pressor in a vein at or near the elbow instead of waiting. Norepinephrine is first; dopamine brings more rhythm trouble. Her target mean pressure is 60 to 65.', ['ssc26', 'sscumem', 'arise']),
  Q('sepsis', 4, 'What did ARISE FLUIDS (2026) find for early pressors with less fluid against more fluid in adults with early septic shock?', ['Fewer deaths with early pressors', 'More kidney failure with early pressors', 'No difference in days alive out of hospital', 'Harm from fluid that stopped the trial early'], 2, 'Both groups had a median of 76 days alive and out of hospital at day 90 (difference 0.0, 95% CI -2.7 to 2.7). Lung edema was less common with less fluid (0.6 against 5.0%). Together with CLOVERS this makes both ways acceptable, so the patient decides.', ['arise', 'clovers']),
  Q('sepsis', 5, 'A 60-year-old has fever, cough and a pressure of 126/74. Lactate is 1.4 and she is alert. You think that sepsis is possible but viral illness is as likely. What fits SSC 2026?', ['Quick work-up, antibiotic within 3 h if still likely', 'Broad antibiotics within 1 hour, as in every patient', 'Procalcitonin now, antibiotic only if it is raised', 'Antibiotic only after a positive blood culture'], 0, 'Without shock and with an uncertain diagnosis, up to 3 hours for a focused work-up is advised. The 1-hour limit is for shock or probable sepsis. Procalcitonin is not advised for the decision to start, and cultures take a day or more.', ['ssc26', 'ssc21']),
  Q('sepsis', 6, 'A 3-year-old, 14 kg, in septic shock has had 3 boluses of 20 mL/kg. The liver edge has moved from 1 to 4 cm and SpO2 has fallen from 97 to 91%. Refill is still 5 seconds. What next?', ['Epinephrine by vein or bone needle', 'A fourth bolus of 20 mL/kg over 5 minutes', 'Hydrocortisone as the only change', 'Furosemide and wait'], 0, 'A growing liver and falling oxygen show overload at 60 mL/kg, and the shock is not fixed: it is time for a vasoactive drug. Epinephrine or norepinephrine are equal choices in 2026. Steroid alone is not a pressor, and furosemide in a child with cold skin drops flow further.', ['sscped']),
  Q('sepsis', 7, 'A 58-year-old man with diabetes has fever, a mean pressure of 57 and leg pain far beyond a faint dusky patch on dark brown skin. Antibiotics and fluid are running. What saves the limb and the life?', ['MRI in the morning', 'Surgical exploration now', 'Adding an antifungal', 'Cooling the leg', 'IV immune globulin first'], 1, 'Pain out of proportion with shock is dying tissue until the surgeon has looked. Antibiotics do not reach tissue without blood flow, and imaging delays the knife. Color change is subtle on dark skin; pain, firmness and speed lead.', ['idsasti', 'ssc26']),
];
const sepsisC = C('sepsis', [
  ['Sepsis (adults, Sepsis-3)', 'Infection plus a rise of 2 or more SOFA points. About 10% die.'],
  ['Septic shock (adults)', 'After fluid: pressor needed for MAP 65 and lactate above 2 mmol/L. Over 40% die.'],
  ['Phoenix sepsis and shock (children)', 'Suspected infection plus 2 points; shock if at least 1 point is in the circulation.'],
  ['Antibiotic time limits', '1 hour with shock or probable sepsis; 3 hours for possible sepsis without shock.'],
  ['Adult fluid, SSC 2026', 'At least 30 mL/kg crystalloid in 3 hours (conditional), checked often; adjusted weight if BMI is over 30.'],
  ['Child fluid, SSC 2026', '10 to 20 mL/kg boluses to 40 to 60 mL/kg in the first hour if intensive care is near; stop for overload.'],
  ['MAP target', '65 mm Hg; 60 to 65 from age 65.'],
  ['Adult pressor order', 'Norepinephrine, vasopressin, epinephrine.'],
  ['When hydrocortisone', 'Adults: pressor at 0.25 mcg/kg/min or more for 4 hours; 200 mg a day.'],
  ['SOFA-2, norepinephrine 0.15', '2 points (old SOFA: 4).'],
]);
const sepsisCases: CaseFile[] = [
  { id: 'case-sepsis-1', topic: 'sepsis', title: 'Confused at breakfast', setting: 'ED resuscitation bay. Mr. Haddad, 76, 82 kg, olive skin. Heart failure with ejection fraction 35%, kidney stones.', src: ['fv-ssc26', 'fv-sscumem', 'fv-arise', 'fv-sepsis3', 'fv-ucd'], takeaway: 'A weak heart changes the size of the bolus, not the duty to treat shock. And a blocked, infected kidney needs a tube, not a fourth antibiotic.',
    steps: [
      { prompt: 'His wife found him confused and shaking. Hands are cool, knees mottled.', data: data([['HR', '104 (takes a beta blocker)'], ['BP', '82/44', 'low'], ['MAP', '57', 'low'], ['Temp', '36.2 °C'], ['Lactate', '4.8 mmol/L', 'high']]), choices: [
        { text: 'No fever, rate only 104: look for a stroke first', feedback: 'Old age removes the fever and the beta blocker hides the rate. Mottled knees do not lie.' },
        { text: 'Treat as septic shock now', correct: true, feedback: 'Right. Cultures, lactate, antibiotic within the hour, fluid, probe on heart and kidneys.' },
        { text: 'qSOFA first, to see if this is sepsis', feedback: 'It is not a single screen, and he is already in shock.' },
      ] },
      { prompt: 'Urine is cloudy. Which first dose?', choices: [
        { text: 'Ceftriaxone 2 g IV now', correct: true, feedback: 'Right for urine from the community; broaden if he has had resistant germs or recent hospital care.' },
        { text: 'Nitrofurantoin 100 mg by mouth', feedback: 'It does not reach blood or kidney.' },
        { text: 'Antibiotic after the urine culture result', feedback: 'That is a day too late.' },
      ] },
      { prompt: 'The nurse hangs 2.5 L (30 mL/kg) and asks for the rate. His ejection fraction is 35%.', choices: [
        { text: 'No fluid at all: heart failure', feedback: 'He is dry from leak and fever, and cold. He needs some.' },
        { text: '500 mL, listen and look, then decide on the next', correct: true, feedback: 'Right. SSC 2026 wants frequent checks, and early pressors did no worse than more fluid in two large trials.' },
        { text: 'All 2.5 L wide open', feedback: 'The trials showed more lung edema with more fluid, even in hearts better than his.' },
      ] },
      { prompt: 'After 1 L: mean pressure 55, refill 5 seconds, a few crackles.', choices: [
        { text: 'Norepinephrine in the elbow vein', correct: true, feedback: 'Right. Check the site every hour and change to a central line when time allows.' },
        { text: 'Phenylephrine pushes until the ICU calls back', feedback: 'It raises the load on a weak heart and slows it. A bridge of minutes, not a plan.' },
        { text: 'Third 500 mL and wait half an hour', feedback: 'He has crackles and is still cold.' },
      ] },
      { prompt: 'Ultrasound: the right kidney is swollen with a stone at the ureter.', choices: [
        { text: 'Urology or radiology to drain it tonight', correct: true, feedback: 'Right. Pus under pressure keeps feeding the blood. Drain first; the stone waits.' },
        { text: 'Tamsulosin, pain relief, and strain the urine', feedback: 'That is for a stone without infection.' },
        { text: 'Change to meropenem and see tomorrow', feedback: 'A stronger drug does not empty a closed space.' },
      ] },
    ] },
  { id: 'case-sepsis-2', topic: 'sepsis', title: 'The girl who stopped arguing', setting: 'Small hospital, 90 minutes from the children\'s ICU. Camila, 6 years, 20 kg, tan skin.', src: ['fv-sscped', 'fv-phoenix', 'fv-prompt', 'fv-ng240'], takeaway: 'In a child the pressure falls last. Refill, color and behavior start the clock.',
    steps: [
      { prompt: 'One day of fever and leg pain. She lets you do anything without protest.', data: data([['HR', '168', 'high'], ['BP', '98/60'], ['Refill', '5 s', 'high'], ['RR', '38', 'high'], ['Hands', 'cold']]), choices: [
        { text: 'Pressure is normal, so this is not shock', feedback: 'Children hold pressure by squeezing vessels until they collapse.' },
        { text: 'Shock with a normal pressure', correct: true, feedback: 'Right. Fast heart, slow refill, cold hands and a quiet child.' },
        { text: 'Dehydration: start oral fluids', feedback: 'There is no fluid loss in the story.' },
      ] },
      { prompt: 'Two tries at a vein have failed. Four minutes have gone.', choices: [
        { text: 'Bone needle in the tibia', correct: true, feedback: 'Right. Blood culture can come from it, and every drug and fluid can go in.' },
        { text: 'A third and fourth try in the foot', feedback: 'Every minute counts, and her veins are shut.' },
        { text: 'IM ceftriaxone and an ambulance', feedback: 'Better than nothing, but muscle has little flow in shock.' },
      ] },
      { prompt: 'You find three small purple spots on the belly and one inside the eyelid. Choose the first minutes.', choices: [
        { text: 'Spinal tap, then antibiotic', feedback: 'Shock and purpura both forbid the tap now.' },
        { text: 'Culture, ceftriaxone 2,000 mg, bolus 200 to 400 mL', correct: true, feedback: 'Right: 100 mg/kg is 2,000 mg; 10 to 20 mL/kg is 200 to 400 mL. Droplet masks for the team.' },
        { text: 'Bolus of 1,200 mL at once', feedback: '60 mL/kg is the limit for the hour, reached in steps with a check after each.' },
      ] },
      { prompt: 'After 40 mL/kg: refill 4 seconds, liver 3 cm, SpO2 93%, pressure 78/36.', choices: [
        { text: 'Epinephrine 0.05 mcg/kg/min now', correct: true, feedback: 'Right: that is 1 mcg/min at 20 kg. Epinephrine or norepinephrine, whichever you can mix now.' },
        { text: 'Wait: vasoactives need a central line', feedback: 'SSC 2026 suggests starting without one.' },
        { text: 'Dexamethasone as the next step for shock', feedback: 'Steroids are not a routine in meningococcal shock.' },
      ] },
      { prompt: 'Lactate 6.1 mmol/L, platelets 74, one vasoactive drug, GCS 13, no oxygen support, mean pressure 50. Phoenix?', choices: [
        { text: '3 points: septic shock', correct: true, feedback: 'Right: lactate 1, drug 1, platelets 1. Mean pressure 50 is above 48, so no point. Call the ICU team before you finish the count.' },
        { text: '1 point: infection only', feedback: 'Lactate, drug and platelets each count.' },
        { text: '7 points: multiple organ failure', feedback: 'GCS 13 scores nothing, and neither does the lung.' },
      ] },
    ] },
];

/* ───────────── 4. meningitis ───────────── */
const mening: Topic = {
  id: 'meningitis', name: 'Meningitis and encephalitis', short: 'Meningitis', pillar: 'fever', hue: 270, icon: 'Brain',
  oneLiner: 'Drugs within the hour, a tap as soon as it is safe, and acyclovir when the patient is not themselves.',
  bigIdeas: [
    'No single sign rules meningitis in or out. Two of four (fever, headache, stiff neck, altered mind) is the adult alarm.',
    'Infants show it as poor feeding, a strange cry, a full soft spot or no fever at all.',
    'Most awake patients need a tap, not a CT. If a CT is needed, drugs go in first.',
    'Dexamethasone rides with the first antibiotic, not after it.',
    'Read the spinal fluid against the age. Nineteen cells can be normal in week 2 and are not in month 6.',
    'Meningitis hurts; encephalitis changes the person. Fever with odd behavior is herpes until shown otherwise.',
  ],
  tools: ['csf-reader', 'lp-or-ct', 'mening-doses'],
  facts: [
    F('The words', '- Meningitis: inflamed lining of brain and cord. Encephalitis: inflamed brain, so behavior, speech or consciousness changes for 24 hours or more.\n- CSF: cerebrospinal fluid. Pleocytosis: more white cells than normal for the age.\n- Aseptic: cells without bacteria on stain and culture; mostly viral.\n- Traumatic tap: the needle hits a vessel and blood mixes in.\n- Kernig sign: pain on straightening the knee with the hip bent. Brudzinski sign: the hips flex when you bend the neck.\n- Purpura: non-blanching spots over 2 mm.', ['iec', 'ng240', 'kernig']),
    F('How it does harm', 'Bacteria cross from blood to CSF, where there are almost no defenses. Their fragments, more so when antibiotics burst them, inflame vessels. The brain swells, vessels clot and the inner ear is hit. This is why steroid timing matters and why hearing is tested afterwards.', ['degans', 'idsa04']),
    F('Who causes it', '- Under 1 month: group B streptococcus, E. coli, rarely Listeria.\n- Children and young adults: pneumococcus, meningococcus; Hib without vaccines.\n- Over 50, pregnancy, alcohol dependence, weak cell immunity: pneumococcus plus Listeria.\n- After head surgery or with a shunt: staphylococci and gram-negative rods.\n- US meningococcus rose to 422 cases in 2023, mostly serogroup Y: adults of 30 to 60, more Black patients and people with HIV; 64% had bacteremia without meningitis, 18% died.', ['msdmen', 'sery']),
    F('Signs in adults', 'Fever, stiff neck and altered mind together: only 44%. At least two of those plus headache: 95%. Neck stiffness has 30% sensitivity in suspected cases, Kernig and Brudzinski 5% each: useful when present, worthless when absent.', ['vdb', 'kernig']),
    F('Signs in children', 'Likelihood ratios for bacterial meningitis:\n- Ill or toxic look 5.8, stiff neck 4.0, bulging soft spot 3.5, Kernig 3.5, Brudzinski 2.5, fever above 40 °C 2.9.\n- Seizure outside the usual age for febrile seizures 4.4.\n- No meningeal signs 0.41, no fever 0.70: neither is enough to stop.\nUnder 2 years the neck is often supple.', ['curtis']),
    F('The first hour', '1. Droplet mask and room until 24 hours of antibiotic are in.\n2. Airway, shock and seizures first ([[shock]], [[seizure]]).\n3. Blood cultures and glucose.\n4. Tap if it is safe and quick.\n5. Dexamethasone, then antibiotics at once, all within 1 hour of arrival.\nIf the tap will take longer, drugs first. Before hospital: ceftriaxone or benzylpenicillin only if it does not delay the transfer, or at once for suspected meningococcal disease.', ['ng240', 'escmid']),
    F('CT before the tap: only for a reason', '- IDSA 2004: weak immunity, known brain disease, new seizure within a week, swollen disc, reduced consciousness, focal deficit.\n- ESCMID 2016: focal deficit, new seizure, GCS under 10, severe weak immunity.\n- NICE 2024: no routine scan; scan for new focal signs, odd pupils, GCS 9 or less or falling.\nThe IDSA list flags 64% of patients, the ESCMID list 39%.\nNo tap at all now: shock, spreading purpura, infected skin, bleeding risk not yet corrected.', ['idsa04', 'escmid', 'ng240'], { varies: true }),
    F('Drugs and doses', 'Over 1 month:\n- Ceftriaxone 50 mg/kg every 12 h (max 4 g a day); adults 2 g every 12 h. The US label allows a first dose of 100 mg/kg.\n- Vancomycin 15 mg/kg every 6 h; adults 15 to 20 mg/kg every 8 to 12 h, then by level.\n- Add ampicillin for Listeria risk: 2 g every 4 h; children 300 mg/kg/day (max 12 g).\n- Shunt or surgery: vancomycin plus ceftazidime, or cefepime or meropenem.\n- UK: ceftriaxone alone, amoxicillin for Listeria risk.\nUnder 1 month: see [[infant-fever]].', ['cps', 'msdmen', 'ctx', 'ng240', 'vanco'], { varies: true }),
    F('Dexamethasone', '0.15 mg/kg every 6 h, adults 10 mg, for 4 days (children 2 to 4). Before or with the first antibiotic.\n- Adults (de Gans, 301 patients): bad outcome RR 0.59, death RR 0.48; the gain was in pneumococcus (bad outcome 26 against 52%).\n- NICE: over 3 months of age. Stop when the germ is not pneumococcus or Hib. Within 12 hours of the first antibiotic it can still start; later ask a specialist.\n- Not for newborns, and not as routine for meningococcal sepsis.', ['degans', 'idsa04', 'ng240', 'cps'], { varies: true }),
    F('Reading CSF', '- Bacterial: 1,000 to 5,000 cells (range under 100 to over 10,000), 80 to 95% neutrophils, high protein, glucose 0.4 of blood or less. About 1 in 10 shows mostly lymphocytes.\n- Viral: 5 to 1,000, lymphocytes, normal glucose; neutrophils may lead on day 1 or 2.\n- Herpes: lymphocytes, often red cells.\n- Tuberculosis: up to 500, lymphocytes, very high protein, low glucose.\n- Gram stain finds pneumococcus in 90%, meningococcus 75%, Listeria one third.\nUpper limits: up to 28 days 19 cells and protein 115 mg/dL; 29 to 56 days 9 cells and 89 mg/dL; later 5 cells and about 45 mg/dL.', ['idsa04', 'csfrev', 'csfcells', 'csfprot']),
    F('Bloody tap', 'Subtract 1 white cell for each 500 to 1,000 red cells (877 in infants) and 1.1 mg/dL of protein per 1,000 red cells. In 2,880 bloody infant taps the correction halved false alarms but sensitivity for bacterial meningitis fell from 88 to 67%. Clearing from tube 1 to 4 suggests trauma. When in doubt, treat and wait for the culture.', ['tapwbc', 'tapprot', 'bms']),
    F('Can this child go home?', 'Bacterial Meningitis Score, 2 months to 18 years, CSF pleocytosis, no antibiotics before, not very ill, no purpura, no shunt: none of positive Gram stain, CSF neutrophils 1,000 or more, CSF protein 80 mg/dL or more, blood neutrophils 10,000 or more, seizure. None of five: NPV 99.9% in 3,295 children; the 2 misses were under 2 months. One item does not prove bacteria; it means treat until cultures are back.', ['bms']),
    F('Encephalitis', 'Altered mind for 24 hours or more plus two of: fever, new seizures, focal signs, 5 or more cells, MRI or EEG change.\n- Start acyclovir before any result: 10 mg/kg IV every 8 h from 12 years. The label dose for 3 months to 12 years is 20 mg/kg; many hospitals use 10 to 15. Newborn 20 mg/kg. Each over 1 hour with fluids.\n- CSF PCR finds 96 to 98% in adults; early or in children it can miss: repeat in 3 to 7 days.\n- Also think: autoimmune (movements, psychosis, seizures in a young person), rabies, West Nile, malaria. Neuro Master goes deeper.', ['iec', 'acv'], { varies: true }),
    F('Slow and special cases', '- Tuberculosis: weeks of headache, sixth nerve palsy, low glucose. Four drugs; steroids lower death (RR 0.75, 95% CI 0.65 to 0.87).\n- Shunt: fever, headache, vomiting or a red track. Neurosurgery taps the shunt; do not tap the back first.\n- HIV: cryptococcal antigen and opening pressure every time.', ['tbster', 'msdmen', 'iec']),
    F('Protect the contacts', 'Meningococcus: household, childcare, and anyone who shared saliva in the 7 days before; staff only if they faced the airway without a mask. Ideally within 24 hours.\n- Rifampin 10 mg/kg (max 600 mg) twice a day for 2 days; under 1 month 5 mg/kg.\n- Ceftriaxone IM once: 125 mg under 15 years, 250 mg from 15; the choice in pregnancy.\n- Ciprofloxacin 20 mg/kg (max 500 mg) once, unless your area has resistance; then azithromycin 10 mg/kg (max 500 mg).\nPneumococcus needs none. Call public health.', ['contacts', 'cipro'], { updated: 'Updated 2024' }),
  ],
  traps: [
    'Sending the patient to CT with the antibiotic still in the pharmacy.',
    'Ruling out meningitis because the neck bends or Kernig is negative.',
    'Calling two cells and a normal glucose safe in a 10-day-old who looks ill.',
    'Giving dexamethasone the next morning, 14 hours after ceftriaxone.',
    'Reading new odd behavior with fever as drugs, delirium or psychiatry.',
    'Forgetting the droplet mask and the roommate.',
  ],
};
const meningQ: Question[] = [
  Q('meningitis', 1, 'A 24-year-old has 12 hours of fever, headache and a stiff neck. GCS 15, no seizure, normal pupils and movement, no immune disease. Arrival was 10 minutes ago. What is first?', ['CT of the head, then tap, then antibiotics', 'Tap now, then steroid and antibiotics', 'Antibiotics now, and a tap tomorrow', 'MRI with contrast before anything else'], 1, 'No guideline asks for a CT in him, and the tap can be done within minutes, so drugs still start inside the hour. A CT adds delay and does not make the tap safer. If the tap stalled, you would give the drugs first.', ['ng240', 'idsa04', 'escmid']),
  Q('meningitis', 2, 'A 61-year-old with fever, right arm weakness and GCS 12 needs a CT. The scanner is free in 25 minutes. What goes in now, after blood cultures?', ['Nothing yet, so that the spinal fluid culture stays clean', 'Ceftriaxone alone', 'Dexamethasone, ceftriaxone, vancomycin, ampicillin', 'Acyclovir alone', 'Mannitol before the scan'], 2, 'Drugs never wait for the scanner. He is over 50, so ampicillin covers Listeria. Focal weakness also makes herpes and abscess possible, so acyclovir is reasonable as an addition, not as the only drug. Cell count and PCR stay useful after a first dose.', ['msdmen', 'idsa04', 'ng240']),
  Q('meningitis', 3, 'CSF of a well 12-day-old: 14 white cells/µL, 3 red cells, protein 96 mg/dL, glucose 48 with blood 76 mg/dL, no organisms. How do you read it?', ['Early bacterial meningitis', 'Viral meningitis, likely enterovirus', 'Within limits for the age', 'Traumatic tap that hides true cells'], 2, 'Up to 28 days the 95th percentile is 19 cells and 115 mg/dL of protein. The glucose ratio is 0.63. By adult limits (5 cells, about 45 mg/dL) this would look abnormal, which is the trap.', ['csfcells', 'csfprot']),
  Q('meningitis', 4, 'A 45-year-old teacher has 3 days of fever and strange behavior, then a seizure. CSF: 88 cells, 92% lymphocytes, 240 red cells in tubes 1 and 4, protein 84 mg/dL, glucose normal. What must start now?', ['Haloperidol and a psychiatry bed', 'Acyclovir 10 mg/kg IV every 8 h', 'Four tuberculosis drugs and a chest film', 'Dexamethasone alone'], 1, 'Fever, changed behavior, a seizure and steady red cells point to herpes encephalitis. Acyclovir starts before the PCR, because delay costs memory and life. Tuberculosis runs for weeks with low glucose. Steroid alone treats nothing here.', ['iec', 'acv']),
  Q('meningitis', 5, 'A 7-year-old, 22 kg, with suspected bacterial meningitis is about to get ceftriaxone. Which dexamethasone order is right?', ['3.3 mg IV every 6 h, first dose now', '10 mg IV once, with the second antibiotic dose', '22 mg IV once, now', 'None: steroids are only for adults'], 0, '0.15 mg/kg x 22 kg = 3.3 mg, before or with the first antibiotic, then every 6 hours. Given the next day it has little to offer. UK and Canadian guidance includes children (NICE: over 3 months), and it stops if the germ is neither pneumococcus nor Hib.', ['cps', 'ng240', 'idsa04']),
  Q('meningitis', 6, 'A 30-day-old has a bloody tap: 40,000 red cells and 62 white cells/µL. Looks well, fever 38.8 °C. What do you do with the corrected count?', ['Corrected count is normal, so stop', 'It is negative, so repeat the tap', 'Treat and wait for the cultures', 'Send the infant home on oral drugs'], 2, '62 minus 40,000/877 is about 16, still above the limit of 9. Even a normal corrected count would not be enough: correction lowered sensitivity for bacterial meningitis from 88 to 67% in infants. Treat until the cultures are read.', ['tapwbc', 'csfcells']),
  Q('meningitis', 7, 'A college student has meningococcal meningitis. Who needs prophylaxis?', ['Everyone in his lecture hall', 'His partner and roommate', 'The clerk who registered him', 'His parents, seen last month'], 1, 'Contacts are the household, childcare, and people who shared saliva in the 7 days before illness. A lecture hall or a front desk is not close contact, and a month ago is outside the window. Use ciprofloxacin once, or another drug where resistance has been reported.', ['contacts', 'cipro']),
];
const meningC = C('meningitis', [
  ['Classic triad in adults', 'Fever, stiff neck, altered mind: 44%. Two of four with headache: 95%.'],
  ['Kernig and Brudzinski, sensitivity in adults', '5% each. Absence means nothing.'],
  ['CT first (NICE 2024)', 'New focal signs, odd pupils, GCS 9 or less or falling. Antibiotics before the scan.'],
  ['Antibiotic limit', '1 hour from arrival.'],
  ['Dexamethasone', '0.15 mg/kg (max 10 mg) every 6 h, before or with the first antibiotic.'],
  ['CSF upper limits, 0 to 28 days', '19 white cells and protein 115 mg/dL.'],
  ['CSF upper limits, 29 to 56 days', '9 white cells and protein 89 mg/dL.'],
  ['Traumatic tap correction', '1 white cell per 500 to 1,000 red cells; protein 1.1 mg/dL per 1,000.'],
  ['When to add ampicillin', 'Newborn, over 50, pregnant, alcohol dependence, weak cell immunity: Listeria.'],
  ['Meningococcal contacts: adult choices', 'Ciprofloxacin 500 mg once, ceftriaxone 250 mg IM once, or rifampin 600 mg twice a day for 2 days.'],
]);
const meningCases: CaseFile[] = [
  { id: 'case-meningitis-1', topic: 'meningitis', title: 'The migraine that would not lift', setting: 'City ED. Darnell, 20, 75 kg, dark brown skin, lives in a dormitory.', src: ['fv-ng240', 'fv-vdb', 'fv-cps', 'fv-msdmen', 'fv-contacts', 'fv-cipro'], takeaway: 'Check the inner eyelids and soles, mask at the door, and let the antibiotic beat the scanner.',
    steps: [
      { prompt: 'Eight hours of the worst headache, fever, vomiting. A friend says that he answers slowly.', data: data([['Temp', '39.3 °C', 'high'], ['HR', '118', 'high'], ['BP', '112/64'], ['GCS', '14', 'low']]), choices: [
        { text: 'Neck bends, so treat as migraine', feedback: 'Neck stiffness misses most cases. Fever, headache and slow answers are three of four.' },
        { text: 'Mask, single room, cultures, call for help', correct: true, feedback: 'Right. Two of the four signs were enough.' },
        { text: 'Flu swab and wait for the result', feedback: 'A positive swab would not explain a slow mind.' },
      ] },
      { prompt: 'You search the skin. Nothing on the arms.', choices: [
        { text: 'Look at eyelids, palate, palms, soles', correct: true, feedback: 'Right: four dark spots on the soles that do not blanch. On dark skin the pale places show them first.' },
        { text: 'No rash, so meningococcus is now unlikely', feedback: 'You have not looked where it shows.' },
        { text: 'Ask for a skin biopsy', feedback: 'There is no time and no need.' },
      ] },
      { prompt: 'GCS falls to 13. Twenty minutes since arrival. No focal sign, no spreading rash, pressure stable.', choices: [
        { text: 'CT, tap, then drugs', feedback: 'That order takes over an hour.' },
        { text: 'Dexamethasone 10 mg, ceftriaxone 2 g, vancomycin now, then the tap', correct: true, feedback: 'Right. Falling consciousness triggers a CT on the IDSA and NICE lists, so the drugs go first.' },
        { text: 'Tap at once, drugs with the result', feedback: 'Results take hours, and he is getting worse.' },
      ] },
      { prompt: 'CT is normal. CSF: 3,200 cells, 93% neutrophils, glucose 11 mg/dL, Gram-negative pairs.', choices: [
        { text: 'Meningococcus: continue ceftriaxone, stop dexamethasone', correct: true, feedback: 'Right. NICE stops steroids unless the germ is pneumococcus or Hib. Vancomycin can stop too once confirmed.' },
        { text: 'Pneumococcus: continue all three drugs for 14 days', feedback: 'Pneumococci are Gram-positive pairs.' },
        { text: 'E. coli: add gentamicin', feedback: 'E. coli are rods.' },
      ] },
      { prompt: 'His roommate and girlfriend are here. The county reports ciprofloxacin-resistant cases.', choices: [
        { text: 'Azithromycin 500 mg once for both', correct: true, feedback: 'Right; rifampin or ceftriaxone also fit. Call public health tonight.' },
        { text: 'Ciprofloxacin 500 mg once for both', feedback: 'Not where resistant strains circulate.' },
        { text: 'Vaccine only', feedback: 'It takes over a week to protect.' },
      ] },
    ] },
  { id: 'case-meningitis-2', topic: 'meningitis', title: 'She called the cat a spoon', setting: 'Children\'s ED. Anya, 8 years, 25 kg, light brown skin.', src: ['fv-iec', 'fv-acv', 'fv-csfrev', 'fv-idsa04'], takeaway: 'Fever plus a changed person is encephalitis. Acyclovir first, proof later, and one negative PCR on day 1 proves little.',
    steps: [
      { prompt: 'Two days of fever and headache. Since this morning she uses wrong words and laughs at nothing.', data: data([['Temp', '38.9 °C', 'high'], ['GCS', '14', 'low'], ['Neck', 'soft']]), choices: [
        { text: 'Delirium from fever: antipyretic and home', feedback: 'A short confused spell at the peak of a fever clears when it falls. Hours of wrong words are a focal sign.' },
        { text: 'Suspect encephalitis', correct: true, feedback: 'Right. Speech lives in the left temporal lobe, the favorite place of herpes.' },
        { text: 'Urgent psychiatry review', feedback: 'Never with a fever and new language trouble.' },
      ] },
      { prompt: 'Her right face and hand start to twitch for 3 minutes, then stop.', choices: [
        { text: 'Tap at once', feedback: 'New focal signs and a seizure: image first.' },
        { text: 'Cultures, ceftriaxone, vancomycin, acyclovir, then imaging', correct: true, feedback: 'Right. Treat both bacteria and herpes before the scanner. Seizure drugs stand ready.' },
        { text: 'Acyclovir after the MRI report', feedback: 'MRI can take hours in a child.' },
      ] },
      { prompt: 'Which acyclovir order?', choices: [
        { text: '500 mg by mouth 5 times a day', feedback: 'Oral drug never reaches enough in the brain.' },
        { text: 'IV over 1 hour every 8 hours, with fluids and creatinine checks', correct: true, feedback: 'Right. The label gives 20 mg/kg (500 mg) at this age; many hospitals choose 10 to 15 mg/kg (250 to 375 mg) to protect the kidney. Follow yours.' },
        { text: 'IV push, then a 24-hour gap', feedback: 'A push throws crystals into the kidney.' },
      ] },
      { prompt: 'MRI: bright left temporal lobe. CSF: 74 lymphocytes, 180 red cells, glucose normal. The first HSV PCR is negative.', choices: [
        { text: 'Stop acyclovir', feedback: 'Early PCR can miss it, more so in children.' },
        { text: 'Continue and repeat the tap in 3 to 7 days', correct: true, feedback: 'Right. Picture and fluid fit; the test may be early.' },
        { text: 'Change to tuberculosis drugs', feedback: 'Two days of illness and normal glucose do not fit.' },
      ] },
      { prompt: 'Four weeks after recovery she has writhing arms and stops speaking. The family asks if the virus is back.', choices: [
        { text: 'Autoimmune encephalitis: tap, neurology', correct: true, feedback: 'Right. Herpes can wake antibodies against the brain receptor NMDAR, often as movements in children. It is treated with immune therapy.' },
        { text: 'Surely a viral relapse: start oral acyclovir at home', feedback: 'Test for the virus too, but never by mouth and never only that.' },
        { text: 'Stress after a hospital stay', feedback: 'Writhing is not stress.' },
      ] },
    ] },
];

/** Moves the choices of each case step round, so that the right one has no usual place. */
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i * 2 + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [infant, child, sepsis, mening],
  questions: [...infantQ, ...childQ, ...sepsisQ, ...meningQ],
  flashcards: [...infantC, ...childC, ...sepsisC, ...meningC],
  cases: [...infantCases, ...childCases, ...sepsisCases, ...meningCases].map(spread),
  notConfirmed: [
    'The AAP 2021 febrile infant guideline is closed. Its steps, cutoffs and antibiotic choices were read in pathways of five US children\'s hospitals that follow it; they differ in small points (procalcitonin 0.3 or 0.5 ng/mL, dose intervals, cefepime or ceftazidime).',
    'The full Surviving Sepsis Campaign 2026 text for adults refused the fetch. Its advice comes from a review and a university summary. The children\'s advice was read in the authors\' copy of the executive summary.',
    'PRoMPT BOLUS (children, balanced fluid or saline) was read in the NIH news release, not in the journal.',
    'The 2026 PECARN study, the HSV studies, CLOVERS, ARISE FLUIDS, de Gans and most CSF reference studies were read as abstracts.',
    'Weight steps for fever medicine come from two hospital charts that agree; no drug label for these over-the-counter products was opened.',
    'Fever in unimmunized children aged 3 to 36 months has no single current national rule; the lower threshold for blood tests is common practice.',
    'The advice to avoid rectal temperatures in neutropenia, the statement that most mothers of infected newborns report no herpes, and the 36 hours of monitoring after IVIG are standard teaching and were not checked in a primary text.',
    'Warm and cold shock are described as in general teaching. The 2026 children\'s guideline gives no preference between epinephrine and norepinephrine.',
    'Ampicillin 2 g every 4 hours for adults and the CSF limits after 56 days (5 cells, about 45 mg/dL of protein) are standard values taken from guideline maximums and textbook ranges.',
    'Hospital use of acyclovir 10 to 15 mg/kg for encephalitis at 3 months to 12 years is common practice to limit kidney injury; the US label states 20 mg/kg.',
    'The bed in the sepsis simulator follows a teaching model. Its curves show direction and trade-offs, not measured patients.',
  ],
};
