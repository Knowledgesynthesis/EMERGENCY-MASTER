import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Breathlessness: sorting, asthma and COPD attacks, pneumonia, collapsed lung and pleural fluid.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `sb-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `sb-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `sb-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('blue', 'Lichtenstein DA, Mezière GA. Lung ultrasound in acute respiratory failure: the BLUE protocol. Chest 2008', 2008, 'https://pubmed.ncbi.nlm.nih.gov/18403664/', 'abstract; tables read in the PMC copy of the follow-up paper'),
  S('bluefull', 'Lung ultrasound signs and BLUE profiles, open text (PMC3734893)', 2013, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3734893'),
  S('signs', 'Lung ultrasound signs: open review (PMC9487212)', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9487212'),
  S('lusreview', 'Maw AM and others. Lung ultrasound and chest radiography for acute heart failure: meta-analysis. JAMA Netw Open 2019', 2019, 'https://doi.org/10.1001/jamanetworkopen.2019.0703', 'abstract only'),
  S('laursen', 'Laursen CB and others. Point-of-care ultrasonography in patients admitted with respiratory symptoms. Lancet Respir Med 2014', 2014, 'https://doi.org/10.1016/S2213-2600(14)70135-3', 'abstract only'),
  S('icon', 'Januzzi JL and others. NT-proBNP in the emergency department (ICON-RELOADED). J Am Coll Cardiol 2018', 2018, 'https://doi.org/10.1016/j.jacc.2018.01.021'),
  S('nivcochrane', 'Berbenetz N and others. Mask ventilation for cardiogenic pulmonary oedema. Cochrane 2019', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6449889'),
  S('aa', 'Mechanisms of hypoxemia and the alveolar gas equation (PMC5234199)', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5234199/'),
  S('aalimit', 'LITFL. Alveolar to arterial gradient', 2020, 'https://litfl.com/a-a-gradient/', 'secondary source for the age formula'),
  S('acidbase', 'Compensation rules in acid-base disorders. Kidney360 2022', 2022, 'https://doi.org/10.34067/KID.0008102021'),
  S('vbg', 'Byrne AL and others. Peripheral venous and arterial blood gas analysis: meta-analysis. Respirology 2014', 2014, 'https://doi.org/10.1111/resp.12225', 'abstract only'),
  S('vco2', 'BestBETs. Venous PCO2 as a screen for arterial hypercapnia', 2014, 'https://bestbets.org/bets/bet.php?id=2596'),
  S('occult', 'Sjoding MW and others. Racial bias in pulse oximetry measurement. N Engl J Med 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7808260/'),
  S('pals', 'American Red Cross. Pediatric respiratory distress or failure, 2025', 2025, 'https://guidelines.redcross.org/wp-content/uploads/2025/12/PALS-Pediatric-Respiratory-Distress-or-Failure.pdf'),
  S('choke', 'AHA and AAP 2025 guidelines: Pediatric basic life support', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/pediatric-basic-life-support'),
  S('gina', 'GINA. Summary guide for asthma management and prevention, 2026', 2026, 'https://ginasthma.org/wp-content/uploads/2026/07/GINA-Summary-Guide-2026-WEB-WMS.pdf'),
  S('cps', 'Canadian Paediatric Society. Managing an acute asthma exacerbation in children, 2021', 2021, 'https://cps.ca/en/documents/position/managing-an-acute-asthma-exacerbation'),
  S('msdtable', 'MSD Manual Professional. Drug treatment of asthma exacerbations (table)', 2025, 'https://www.msdmanuals.com/professional/multimedia/table/pharmacologic-treatment-of-asthma-exacerbations'),
  S('msdasthma', 'MSD Manual Professional. Treatment of acute asthma exacerbations', 2025, 'https://www.msdmanuals.com/professional/pulmonary-disorders/asthma-and-related-disorders/treatment-of-acute-asthma-exacerbations'),
  S('childmn', 'Children’s Minnesota. Asthma emergency and inpatient guideline', 2024, 'https://www.childrensmn.org/references/CDS/asthma-ed-inpatient-guideline-external.pdf', 'hospital guideline'),
  S('ukchild', 'BTS, NICE and SIGN. Acute asthma in children, 2024', 2024, 'https://rightdecisions.scot.nhs.uk/asthma-pathway-bts-nice-sign-sign-244/managing-acute-asthma/management-of-acute-asthma-in-children/acute-asthma-in-children'),
  S('ukadult', 'BTS, NICE and SIGN. Treatment of acute asthma in adults, 2024', 2024, 'https://rightdecisions.scot.nhs.uk/asthma-pathway-bts-nice-sign-sign-244/managing-acute-asthma/management-of-acute-asthma-in-adults/treatment-of-acute-asthma-in-adults'),
  S('dexa', 'Keeney GE and others. Dexamethasone for acute asthma exacerbations in children: meta-analysis. Pediatrics 2014', 2014, 'https://doi.org/10.1542/peds.2013-2273', 'abstract only'),
  S('mg3', 'Goodacre S and others. Intravenous or nebulised magnesium in severe acute asthma (3Mg). Lancet Respir Med 2013', 2013, 'https://doi.org/10.1016/S2213-2600(13)70070-5', 'abstract only'),
  S('mgadult', 'Kew KM and others. Intravenous magnesium sulfate for adults with acute asthma. Cochrane 2014', 2014, 'https://doi.org/10.1002/14651858.CD010909.pub2', 'abstract only'),
  S('mgchild', 'Griffiths B, Kew KM. Intravenous magnesium sulfate for children with acute asthma. Cochrane 2016', 2016, 'https://doi.org/10.1002/14651858.CD011050.pub2', 'abstract only'),
  S('mgneb', 'Schuh S and others. Nebulized magnesium in refractory pediatric asthma. JAMA 2020', 2020, 'https://doi.org/10.1001/jama.2020.19839', 'abstract only'),
  S('mgbag', 'Magnesium sulfate in water for injection, label. Pfizer', 2024, 'https://labeling.pfizer.com/ShowLabeling.aspx?id=4512'),
  S('ipraadult', 'Cochrane. Combined beta-agonists and anticholinergics in adults with acute asthma', 2017, 'https://www.cochrane.org/evidence/CD001284_combined-beta-agonists-and-anticholinergics-compared-beta-agonists-alone-adults-asthma-treated', 'plain summary'),
  S('iprachild', 'Cochrane. Combined inhaled anticholinergics and beta-agonists in children with acute asthma', 2013, 'https://www.cochrane.org/evidence/CD000060_combined-inhaled-anticholinergics-and-beta2-agonists-initial-treatment-acute-asthma-children', 'plain summary'),
  S('nivasthma', 'Cochrane. Mask ventilation for respiratory failure in severe acute asthma', 2012, 'https://www.cochrane.org/evidence/CD004360_non-invasive-positive-pressure-ventilation-treatment-respiratory-failure-due-severe-acute', 'plain summary'),
  S('mandala', 'Papi A and others. Albuterol-budesonide rescue inhaler for asthma (MANDALA). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2203163', 'abstract only'),
  S('airsupra', 'Airsupra (albuterol and budesonide) label, revised September 2025', 2025, 'https://nctr-crs.fda.gov/fdalabel/services/spl/set-ids/e60aa9f9-5139-44df-b886-ebddc3c7eb13/spl-doc'),
  S('gold', 'GOLD. Pocket guide to COPD, 2026 report', 2026, 'https://goldcopd.org/wp-content/uploads/2025/11/GOLD-Pocket-Guide-2026-v1.1-20Nov2025_WMV.pdf'),
  S('rome', 'Celli BR and others. An updated definition and severity classification of COPD exacerbations: the Rome proposal', 2021, 'https://discovery.ucl.ac.uk/10135646/7/Hurst_rccm.202108-1819pp.pdf'),
  S('austin', 'Austin MA and others. Effect of high flow oxygen on mortality in COPD patients before hospital. BMJ 2010', 2010, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2957540/'),
  S('reduce', 'Leuppi JD and others. Short-term vs conventional glucocorticoid therapy in COPD exacerbations (REDUCE). JAMA 2013', 2013, 'https://doi.org/10.1001/jama.2013.5023', 'abstract only'),
  S('nivcopd', 'Osadnik CR and others. Mask ventilation for hypercapnic failure in COPD. Cochrane 2017', 2017, 'https://doi.org/10.1002/14651858.CD004104.pub4', 'abstract only'),
  S('btsniv', 'BTS and ICS. Ventilatory management of acute hypercapnic respiratory failure in adults. Thorax 2016', 2016, 'https://thorax.bmj.com/content/71/Suppl_2/ii1'),
  S('ats2026', 'American Thoracic Society. Noninvasive respiratory support in acute respiratory failure, 2026', 2026, 'https://doi.org/10.1093/ajrccm/aamag302'),
  S('msdcopd', 'MSD Manual Professional. Treatment of acute COPD exacerbation', 2025, 'https://msdmanuals.com/professional/pulmonary-disorders/chronic-obstructive-pulmonary-disease-and-related-disorders/treatment-of-acute-copd-exacerbation'),
  S('ats2019', 'Metlay JP and others. Diagnosis and treatment of adults with community-acquired pneumonia (ATS/IDSA). 2019', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6812437/'),
  S('ats2025', 'American Thoracic Society. Community-acquired pneumonia guideline 2025', 2025, 'https://doi.org/10.1164/rccm.202507-1692ST'),
  S('curb', 'Lim WS and others. Defining pneumonia severity on presentation to hospital (CURB-65). Thorax 2003', 2003, 'https://doi.org/10.1136/thorax.58.5.377', 'deaths by score from the derivation cohort, read in secondary reprints'),
  S('psi', 'Fine MJ and others. A prediction rule to identify low-risk patients with pneumonia. N Engl J Med 1997', 1997, 'https://doi.org/10.1056/NEJM199701233360402', 'abstract; classes IV and V from a secondary table'),
  S('psitable', 'MSD Manual Professional. Pneumonia Severity Index table', 2025, 'https://www.msdmanuals.com/professional/multimedia/table/risk-stratification-for-community-acquired-pneumonia-the-pneumonia-severity-index'),
  S('capecod', 'Dequin PF and others. Hydrocortisone in severe community-acquired pneumonia (CAPE COD). N Engl J Med 2023', 2023, 'https://doi.org/10.1056/NEJMoa2215145', 'abstract only'),
  S('hap', 'Kalil AC and others. Hospital-acquired and ventilator-associated pneumonia (IDSA/ATS). 2016', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4981759/'),
  S('pids', 'Bradley JS and others. Community-acquired pneumonia in infants and children (PIDS/IDSA). 2011', 2011, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3202323'),
  S('pids2026', 'IDSA and PIDS. Community-acquired pneumonia in infants and children: effusion and empyema update 2026', 2026, 'https://www.idsociety.org/practice-guideline/community-acquired-pneumonia-in-infants-and-children/'),
  S('safer', 'Pernica JM and others. Short-course antimicrobial therapy for pediatric pneumonia (SAFER). JAMA Pediatr 2021', 2021, 'https://doi.org/10.1001/jamapediatrics.2020.6735', 'abstract only'),
  S('scout', 'Williams DJ and others. Short- vs standard-course outpatient antibiotic therapy for pneumonia in children (SCOUT-CAP). JAMA Pediatr 2022', 2022, 'https://doi.org/10.1001/jamapediatrics.2021.5547', 'abstract only'),
  S('capit', 'Bielicki JA and others. Amoxicillin dose and duration in children with pneumonia (CAP-IT). JAMA 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8564579/'),
  S('epickids', 'Jain S and others. Community-acquired pneumonia requiring hospitalization among US children (EPIC). N Engl J Med 2015', 2015, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4697461/'),
  S('flu', 'CDC. Influenza antiviral medications: summary for clinicians, December 2026', 2026, 'https://www.cdc.gov/flu/hcp/antivirals/summary-clinicians.html'),
  S('acs', 'CHOC. Acute chest syndrome in sickle cell disease care guideline', 2023, 'https://choc.org/files/careguidelines/Acute_Chest_Syndrome_in_Sickle_Cell_Disease_Care_Guideline.pdf', 'hospital guideline'),
  S('tb', 'CDC. Self-study modules on tuberculosis, module 5: infectiousness and infection control', 2024, 'https://www.cdc.gov/tb/media/pdfs/Self_Study_Module_5_Infectiousness_and_Infection_Control.pdf'),
  S('silhouette', 'Radiopaedia. Silhouette sign', 2024, 'https://radiopaedia.org/articles/silhouette-sign-x-ray', 'secondary source'),
  S('brown', 'Brown SGA and others. Conservative versus interventional treatment for spontaneous pneumothorax. N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa1910775', 'abstract only'),
  S('rampp', 'Hallifax RJ and others. Ambulatory management of primary spontaneous pneumothorax (RAMPP). Lancet 2020', 2020, 'https://pubmed.ncbi.nlm.nih.gov/32622394/', 'abstract only'),
  S('btspath', 'British Thoracic Society. Pleural disease guideline 2023, clinical pathways', 2023, 'https://brit-thoracic.org.uk/document-library/guidelines/pleural-disease/bts-guideline-for-pleural-disease-appendix-1-clinical-pathwaysdecision-trees'),
  S('bts2023', 'Roberts ME and others. British Thoracic Society guideline for pleural disease. Thorax 2023', 2023, 'https://thorax.bmj.com/content/78/11/1143'),
  S('ers', 'Walker S and others. ERS/EACTS/ESTS guideline on adults with spontaneous pneumothorax. Eur Respir J 2024', 2024, 'https://doi.org/10.1183/13993003.00797-2023', 'abstract only'),
  S('accp', 'Baumann MH and others. Management of spontaneous pneumothorax: ACCP Delphi consensus. Chest 2001', 2001, 'https://doi.org/10.1378/chest.119.2.590', 'abstract only; the 3 cm cutoff comes from an Australian state guide'),
  S('aci', 'NSW Agency for Clinical Innovation. Spontaneous pneumothorax treatment options', 2024, 'https://aci.health.nsw.gov.au/networks/eci/clinical/tools/respiratory/spontaneous-pneumothorax/spontaneous-pneumothorax-treatment-options'),
  S('acisize', 'NSW Agency for Clinical Innovation. Spontaneous pneumothorax size and options', 2024, 'https://aci.health.nsw.gov.au/networks/eci/clinical/tools/respiratory/spontaneous-pneumothorax/spontaneous-pneumothorax-management-options'),
  S('breathe', 'Shorthose M and others. The contemporary management of spontaneous pneumothorax in adults. Breathe 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10790175'),
  S('roberts', 'Roberts DJ and others. Clinical presentation of patients with tension pneumothorax. Ann Surg 2015', 2015, 'https://doi.org/10.1097/SLA.0000000000001073', 'abstract only'),
  S('tension', 'MSD Manual Professional. Tension pneumothorax', 2025, 'https://www.msdmanuals.com/professional/injuries-poisoning/thoracic-trauma/tension-pneumothorax'),
  S('inaba', 'Inaba K and others. Radiologic evaluation of alternative sites for needle decompression. Arch Surg 2012', 2012, 'https://doi.org/10.1001/archsurg.2012.751', 'abstract only'),
  S('needlemeta', 'Needle decompression of tension pneumothorax: meta-analysis of chest wall and failure. World J Emerg Surg 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12087068/'),
  S('childneedle', 'Optimal needle size for decompression in children: a CT-based study. Scand J Trauma Resusc Emerg Med 2019', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6788035/'),
  S('newborn', 'MSD Manual Professional. Pulmonary air-leak syndromes in the newborn', 2025, 'https://www.msdmanuals.com/professional/pediatrics/respiratory-problems-in-neonates/pulmonary-air-leak-syndromes'),
  S('rch', 'Royal Children’s Hospital Melbourne. Thoracocentesis and chest drain insertion', 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/Thoracocentesis_and_chest_drain_insertion/', 'hospital guideline'),
  S('pigtail', 'Kulvatunyou N and others. Pigtail catheter versus chest tube in traumatic pneumothorax. Br J Surg 2014', 2014, 'https://doi.org/10.1002/bjs.9377', 'abstract only'),
  S('pcat', 'Kulvatunyou N and others. 14 Fr catheter versus 28 to 32 Fr tube for traumatic hemothorax (P-CAT). 2021', 2021, 'https://pubmed.ncbi.nlm.nih.gov/33843831', 'abstract only'),
  S('ct35', 'Observation of traumatic pneumothorax by the 35 mm rule (PMC11051943)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11051943'),
  S('ustrauma', 'Cochrane. Chest ultrasound against supine film for traumatic pneumothorax', 2020, 'https://www.cochrane.org/evidence/CD013031_how-accurate-chest-ultrasonography-compared-supine-chest-radiography-diagnosis-traumatic', 'plain summary'),
  S('lightmis', 'Porcel JM. Pearls and myths in pleural fluid analysis: misclassified transudates', 2013, 'https://pubmed.ncbi.nlm.nih.gov/23508114/', 'abstract and a journal club summary'),
  S('pleuraproc', 'BTS clinical statement on pleural procedures, 2023', 2023, 'https://brit-thoracic.org.uk/document-library/clinical-statements/pleural-procedures/bts-clinical-statement-on-pleural-procedures'),
  S('effusion', 'MSD Manual Professional. Pleural effusion', 2025, 'https://www.msdmanuals.com/en-gb/professional/pulmonary-disorders/mediastinal-and-pleural-disorders/pleural-effusion'),
  S('triangle', 'Radiopaedia. Triangle of safety', 2024, 'https://radiopaedia.org/articles/triangle-of-safety?lang=gb', 'secondary source'),
];

/* ───────── 1. dyspnea ───────── */
const dyspneaT: Topic = {
  id: 'dyspnea', name: 'Short of breath', short: 'Breathless', pillar: 'chest', hue: 205, icon: 'Wind',
  oneLiner: 'Sort by sound, by side and by speed of onset, treat what is failing now, and leave anxiety for the end.',
  bigIdeas: [
    'Look first: words per breath, posture, muscles, color of gums and palms, alertness. That decides the room, not the diagnosis.',
    'Sound and side do most of the sorting: wheeze, crackles, silence or a clear chest; both sides or one.',
    'Ultrasound beats the film for wet lung, solid lung, fluid and air, and it takes minutes.',
    'A clear chest with fast breathing points outside the lung: acid blood, low hemoglobin, a clot, sepsis.',
    'Slow breathing after fast breathing is not recovery. It is the last stage.',
  ],
  tools: ['breath-detective', 'lung-ultrasound', 'gas-reader'],
  facts: [
    F('The words', '- Dyspnea: the feeling of not getting enough breath.\n- Respiratory distress: hard work that still keeps up. Respiratory failure: gas exchange or effort no longer keeps up.\n- Hypoxemia: low oxygen in the blood. Hypercapnia: high carbon dioxide.\n- Wheeze: musical notes, mostly on breathing out, from narrow lower airways. Stridor: one harsh note on breathing in, from the throat or windpipe.\n- Crackles: fine clicks of wet or stiff air spaces opening.\n- A-a gradient: oxygen in the air sac minus oxygen in the artery.\n- CPAP: one steady mask pressure. Bilevel: a higher pressure in, a lower one out.', ['aa', 'pals']),
    F('The first two minutes', '- Sit the patient up, or leave a child on the parent\'s lap.\n- Oxygen if low: aim at 92 to 96%, or 88 to 92% when CO2 retention is likely (COPD, severe obesity, weak muscles).\n- Read words per breath, muscles in the neck, alertness.\n- Listen top and bottom, both sides. Silence on one side with low pressure: treat [[pneumothorax]] now.\n- Hives, swelling or a new drug or food: [[anaphylaxis]], epinephrine in the thigh first.\n- Monitor, line, bedside ultrasound, then film and gas.', ['austin', 'tension', 'gina']),
    F('How fast is too fast in a child', 'Count for a full minute in a calm child. Fast means:\n- under 2 months: over 60\n- 2 to 12 months: over 50\n- 1 to 5 years: over 40\n- over 5 years: over 20\nFever and crying raise the count. Grunting, head bobbing, pulling in between ribs and a flared nose show work. A rate that falls while the child gets sleepier, poor air entry and a slow pulse are late signs before arrest.', ['pids', 'pals']),
    F('Sort by sound and side', '- Wheeze, both sides: asthma, COPD, bronchiolitis, or a wet lung from the heart.\n- Wheeze or quiet breath, one side, sudden: inhaled object.\n- Fine crackles at both bases: heart failure. Coarse sound in one patch with fever: pneumonia.\n- Silent on one side: air (drum-like) or fluid (dull).\n- Stridor: the upper airway, see [[child-breathing]] and [[throat-neck]].\n- Clear chest: acidosis, anemia, sepsis, embolus, weak muscles, and only then panic.', ['blue', 'effusion']),
    F('Lung ultrasound: five pictures', '- A lines with sliding: dry lung. Fits asthma or COPD (sensitivity 89%, specificity 97%).\n- Three or more B lines per view on both sides: edema (97% and 95%).\n- No sliding and a lung point: pneumothorax (88% and 100%).\n- Tissue-like lung with moving air dots: pneumonia (89% and 94% with the other profiles).\n- Black space above the diaphragm: fluid.\nThese figures come from one expert intensive care team. In 320 breathless ED patients, adding heart, lung and leg ultrasound raised the correct diagnosis at 4 hours from 64% to 88%.', ['blue', 'bluefull', 'laursen']),
    F('Heart or lung? Ultrasound, film, peptide', 'For acute heart failure in six head-to-head studies, ultrasound found 88% (75 to 95%) and the film 73% (70 to 76%). So a clear film does not clear the heart.\nNT-proBNP under 300 pg/mL makes acute heart failure unlikely (sensitivity 94%). Values that support it rise with age: 450 under 50 years, 900 from 50 to 75, 1,800 over 75. Kidney disease raises it; obesity lowers it.', ['lusreview', 'icon']),
    F('Wet lung from the heart: mask first', 'Clues: cannot lie flat, wakes at night, high pressure, crackles, B lines on both sides. Sit up and start CPAP, about 10 cmH2O in most trials, or bilevel about 15 over 5. In 24 trials mask pressure lowered intubation (risk ratio 0.49, 0.38 to 0.62) and probably deaths (0.65, 0.51 to 0.82). It needs an awake patient with a pressure that can take it. Vasodilators, diuretics and causes: Cardio Master.', ['nivcochrane']),
    F('Wheeze that is not asthma', '- Heart failure in an older adult: wheeze plus B lines.\n- Inhaled object: toddler, sudden, one side. Normal film in many.\n- Bronchiolitis: under 1 year with a cold; albuterol does not help ([[child-breathing]]).\n- Anaphylaxis: wheeze with hives, vomiting or low pressure.\n- Upper airway: stridor carried down to the chest. Listen over the neck.\n- Wheeze that never cleared since birth: fixed narrowing, needs a specialist.', ['blue', 'gina', 'cps']),
    F('Blood gas in four steps', '- pH: acid under 7.35, alkaline over 7.45.\n- Driver: does CO2 or bicarbonate move the same way as the pH?\n- Time: a CO2 rise of 10 mmHg lifts bicarbonate by 1 if new, by 3.5 if weeks old.\n- Gradient on room air at sea level: 0.21 x 713 - CO2/0.8 - PaO2. Upper limit about age/4 + 4 mmHg. Normal with high CO2: weak pump, good lung. Wide: the lung or its blood flow is ill.\nIn metabolic acidosis expect CO2 = 1.5 x bicarbonate + 8, give or take 2. A higher CO2 than that means a tiring patient.', ['acidbase', 'aa', 'aalimit']),
    F('Venous gas: what it can tell', 'Arterial pH is about 0.03 higher than venous. A venous CO2 of 45 mmHg or less ruled out high arterial CO2 in the COPD studies. Above 45 the venous number is not exact: take an arterial sample if the plan hangs on it. Venous oxygen says nothing about the lungs.', ['vbg', 'vco2']),
    F('The oximeter can flatter', 'In a US hospital, 12% of Black patients with a reading of 92 to 96% had a true saturation under 88%, against 4% of white patients. Cold hands, nail polish, shock and carbon monoxide mislead too. On dark skin look for blue or gray at the gums, tongue and palms. If the patient looks worse than the number, get an arterial gas.', ['occult']),
    F('Name anxiety last', 'Panic gives tingling, cramped hands, a clear chest, normal saturation, low CO2 and a normal gradient. The same picture opens ketoacidosis, sepsis, aspirin poisoning and an embolus. Check glucose, temperature, pulse after rest, saturation on walking and a venous gas. A pulmonary embolism is a possible cause of any unexplained breathlessness; Cardio Master covers its work-up.', ['acidbase', 'aa']),
    F('Who can go home', 'Home: cause named, speaks in sentences, rate and saturation near their usual on air, walks across the room without a drop, eats and drinks, has the drug in hand and a visit booked. Admit or observe: new oxygen need, a cause you cannot name, infants under 3 months with distress, or no safe place to return to.', ['gina', 'pids']),
  ],
  traps: [
    'Calling wheeze in an 80-year-old asthma. First attack at that age is the heart until ultrasound says otherwise.',
    'Reading a normal saturation as normal breathing. Saturation says nothing about CO2, acid or hemoglobin.',
    'Relief when a tiring child slows from 60 to 24 breaths. Check alertness and air entry.',
    'Sending a breathless, wheezing toddler home on a normal film after a choking story.',
    'Mask pressure on a chest that has not been checked for a collapsed lung.',
  ],
};
const dyspneaQ: Question[] = [
  Q('dyspnea', 1, 'An 81-year-old woman wakes at 3 am gasping. BP 198/104, SpO2 84% on air, wheeze and fine crackles on both sides. Ultrasound shows five B lines in every front window. Best first treatment?', ['Albuterol every 20 minutes', 'CPAP by mask, sitting up', 'Ceftriaxone and azithromycin', '30 mL/kg of saline'], 1, 'B lines on both sides with high pressure mean a wet lung from the heart, and the wheeze is swollen airways. CPAP roughly halves the need for intubation. Albuterol treats the wrong disease, antibiotics need a focus of infection, and saline adds to the flood.', ['nivcochrane', 'lusreview']),
  Q('dyspnea', 2, 'A 3-year-old with pneumonia breathed 62 times a minute an hour ago. Now the rate is 26, the child does not look at you, and you hear little air. What does this mean?', ['The antibiotic is working', 'Fever has come down and she rests', 'Respiratory failure is near', 'Pain relief has worked at last'], 2, 'A slower rate with less alertness and poor air entry is exhaustion, a late sign before arrest. Support breathing now and call for help. Real recovery brings a slower rate with a brighter child and better air entry. A lower temperature explains a few breaths a minute, not sleepiness.', ['pals']),
  Q('dyspnea', 3, 'A 24-year-old breathes deeply 34 times a minute. Chest clear, SpO2 99%. Gas on air: pH 7.16, PaCO2 20, bicarbonate 7, PaO2 118. What is the best next test?', ['Glucose and ketones', 'CT of the chest with contrast', 'Peak flow before and after albuterol', 'Sputum culture'], 0, 'Bicarbonate is the first fall and CO2 of 20 is close to 1.5 x 7 + 8 = 18.5, so healthy lungs are answering acid blood. The gradient, 150 - 25 - 118 = 7, is normal. Imaging the chest or testing airflow looks in the wrong organ.', ['acidbase', 'aa']),
  Q('dyspnea', 4, 'Lung ultrasound of a breathless 30-year-old: A lines on the right front, no pleural sliding, and a spot at the side where sliding comes and goes with each breath. What is this spot?', ['Lung pulse', 'Lung point', 'Shred sign', 'Sinusoid sign'], 1, 'The lung point is the edge where collapsed lung touches the chest wall again; it was 100% specific for pneumothorax. A lung pulse is heartbeat seen at a still pleura and argues against air. The shred sign belongs to pneumonia and the sinusoid sign to fluid.', ['bluefull', 'signs']),
  Q('dyspnea', 5, 'A 68-year-old with dark brown skin and pneumonia has SpO2 93% but is restless, with gray gums. What next?', ['Accept 93% and recheck in 2 hours', 'Arterial blood gas now', 'Move the probe to a toe only', 'A drug for anxiety'], 1, 'Pulse oximeters missed a true saturation under 88% in about 12% of Black patients reading 92 to 96%. Restlessness and gray gums say hypoxemia, so measure it. Waiting trusts the wrong number, another probe site has the same bias, and calming a hypoxic patient can stop the breathing.', ['occult']),
  Q('dyspnea', 6, 'A man of 60 who was never ill has PaCO2 66, bicarbonate 27, PaO2 58 on room air at sea level. His chest is clear. What does the gradient say?', ['Wide: the air sacs are ill or full of fluid', 'Cannot be judged on room air', 'Normal: he moves too little air', 'Negative: laboratory error'], 2, 'Alveolar oxygen is 150 - 66/0.8 = 67, so the gradient is about 9, under the limit of 19 at his age. The low oxygen comes from too little breath: opioid, stroke or weak muscles. Room air is the condition in which the gradient is easiest to judge.', ['aa', 'aalimit']),
];
const dyspneaC = C('dyspnea', [
  ['Respiratory distress against failure', 'Distress: hard work that keeps up. Failure: oxygen, CO2 or effort no longer keeps up.'],
  ['Fast breathing by age', 'Under 2 months over 60; 2 to 12 months over 50; 1 to 5 years over 40; over 5 years over 20.'],
  ['B line', 'A bright ray from the pleura to the bottom of the screen that moves with the lung. Three or more in a view: wet zone.'],
  ['Lung point', 'The place where sliding starts and stops. Specific for pneumothorax.'],
  ['A-a gradient on room air at sea level', '150 - PaCO2/0.8 - PaO2. Upper limit about age/4 + 4 mmHg.'],
  ['CO2 up by 10: bicarbonate?', 'Up 1 if new, up about 3.5 if old.'],
  ['NT-proBNP that makes acute heart failure unlikely', 'Under 300 pg/mL, at any adult age.'],
  ['CPAP in lung edema: usual trial pressure and effect', 'About 10 cmH2O; intubation risk ratio 0.49.'],
  ['High CO2 with a normal gradient', 'Weak pump, healthy lungs: opioid, brain, nerve or muscle.'],
]);
const dyspneaCases: CaseFile[] = [
  { id: 'case-dyspnea-1', topic: 'dyspnea', title: 'The quiet right side', setting: 'Community ED, Saturday. Ravi, 22 months, 12 kg, brown skin, coughed hard at a party an hour ago.', src: ['sb-blue', 'sb-pals', 'sb-cps', 'sb-choke'], takeaway: 'Sudden, one-sided and no cold: an inhaled object until someone has looked, whatever the film shows.',
    steps: [
      { prompt: 'He sits on his mother\'s lap, awake, pulling in a little between the ribs.', data: data([['RR', '42', 'high'], ['HR', '138'], ['SpO2', '94% on air'], ['Temperature', '36.8 °C (98.2 °F)'], ['Right chest', 'less air, a wheeze on breathing out'], ['Left chest', 'clear']]), choices: [
        { text: 'Bronchiolitis: suction the nose and watch', feedback: 'No runny nose, no fever, one side only, and a start in seconds. That is not a virus.' },
        { text: 'First asthma attack: three rounds of albuterol', feedback: 'Asthma wheezes on both sides. One-sided wheeze needs another cause.' },
        { text: 'Inhaled object: keep him calm on the lap', correct: true, feedback: 'Right. Sudden cough while eating plus one-sided sound is the story. Crying can shift the object, so leave him where he is calm.' },
      ] },
      { prompt: 'The front film is read as normal. The mother asks if you can all go home.', choices: [
        { text: 'Yes, with a return sheet', feedback: 'Nuts and plastic do not show on film. The story and the exam outweigh it.' },
        { text: 'No: ask for bronchoscopy today', correct: true, feedback: 'Right. The story and one-sided signs are enough to look inside.' },
        { text: 'CT with contrast first in every child', feedback: 'CT can help when the story is weak. Here it only delays the look and the removal.' },
      ] },
      { prompt: 'While you wait, he coughs, turns gray at the gums and makes no sound. He is still awake.', data: data([['SpO2', '78%', 'low'], ['Cry', 'silent', 'high']]), choices: [
        { text: 'Five back blows, then five abdominal thrusts, repeat', correct: true, feedback: 'Right. The object has moved to the windpipe. He is over 1 year and awake, so alternate back blows and abdominal thrusts. If he goes limp, start CPR.' },
        { text: 'Sweep the mouth with a finger, even if you see nothing there', feedback: 'A blind sweep can push it deeper. Remove only what you see.' },
        { text: 'Nebulized epinephrine', feedback: 'It shrinks swelling. It does not move a peanut.' },
      ] },
      { prompt: 'He coughs, cries and turns pink. Air entry is again less on the right. What now?', choices: [
        { text: 'Danger is over: feed him, watch for an hour, and send him home', feedback: 'The object is still there and has moved once already.' },
        { text: 'Albuterol every 4 hours and a night of observation on the ward', feedback: 'It treats muscle in the airway wall. There is a solid object inside.' },
        { text: 'Nothing by mouth, a skilled airway team beside him, operating room now', correct: true, feedback: 'Right. He has shown that it can block the windpipe. Stay with him until it is out. For the airway plan see Intubation.' },
      ] },
    ] },
  { id: 'case-dyspnea-2', topic: 'dyspnea', title: 'Wheeze at 3 am', setting: 'Mr. Novak, 74, light skin, smoked until 50. The crew gave two albuterol treatments with no change.', src: ['sb-nivcochrane', 'sb-lusreview', 'sb-icon'], takeaway: 'New wheeze in an older adult is the heart until the ultrasound says dry.',
    steps: [
      { prompt: 'He sits bolt upright and speaks in single words.', data: data([['BP', '204/112', 'high'], ['HR', '118', 'high'], ['RR', '36', 'high'], ['SpO2', '83% on air', 'low'], ['Chest', 'wheeze on both sides, crackles at the bases']]), choices: [
        { text: 'Third albuterol treatment, ipratropium and a steroid', feedback: 'Two treatments did nothing. Ask why he wheezes before giving more.' },
        { text: 'Oxygen, sit up, ultrasound of the lungs now', correct: true, feedback: 'Right. One minute with the probe separates dry wheeze from wet wheeze.' },
        { text: 'Send him to CT', feedback: 'He cannot lie flat. The bedside answers the question.' },
      ] },
      { prompt: 'Every window shows four or more B lines. The pleura slides on both sides.', choices: [
        { text: 'CPAP at about 10 cmH2O, and lower the pressure', correct: true, feedback: 'Right. The lungs are wet and there is no collapse. Drugs and doses are in Cardio Master.' },
        { text: 'Bilateral pneumonia: antibiotic and 2 L of saline', feedback: 'No fever, sudden start, pressure of 204. Saline would harm him.' },
        { text: 'Needle in both sides', feedback: 'Sliding and B lines both exclude air at that spot.' },
      ] },
      { prompt: 'After 15 minutes on the mask.', data: data([['RR', '24', 'high'], ['SpO2', '95%'], ['BP', '158/88', 'high'], ['Look', 'speaks in phrases, awake']]), choices: [
        { text: 'Take the mask off, he is cured, and move him to the ward', feedback: 'Fluid comes back when the pressure stops too early. Wean over time.' },
        { text: 'Go on, and look for the trigger: ECG and troponin', correct: true, feedback: 'Right. A heart attack, a new rhythm, missed pills or a valve can start it. The ECG comes first.' },
        { text: 'Raise CPAP to 20', feedback: 'He is better. More pressure lowers the return of blood to the heart.' },
      ] },
      { prompt: 'NT-proBNP is 6,200 pg/mL. The first film was read as clear lungs. How do you read the pair?', choices: [
        { text: 'The film wins: not the heart', feedback: 'The film missed about a quarter of acute heart failure in head-to-head studies.' },
        { text: 'The peptide alone proves it', feedback: 'Kidney disease, age and rhythm raise it. It supports the picture; it does not stand alone.' },
        { text: 'Heart failure: exam, ultrasound and level agree', correct: true, feedback: 'Right. Over 75 the supporting level is 1,800, at 74 it is 900, and he is far above both.' },
      ] },
    ] },
];

/* ───────── 2. asthma and COPD ───────── */
const asthmaT: Topic = {
  id: 'asthma-copd', name: 'Asthma and COPD attacks', short: 'Asthma, COPD', pillar: 'chest', hue: 190, icon: 'Activity',
  oneLiner: 'Open the airway in the first hour, start the steroid early, fear a normal CO2, and never discharge on albuterol alone.',
  bigIdeas: [
    'Grade the attack in one minute: words, muscles, air entry, saturation, then PRAM in children or peak flow in adults.',
    'Three rounds of albuterol with ipratropium and a steroid, all inside the first hour. Then judge.',
    'Loud wheeze is air moving. A silent chest is the danger.',
    'In an attack CO2 should be low. At 40 it is a warning, above 40 the pump is failing.',
    'COPD: oxygen to 88 to 92%, and a bilevel mask when pH is 7.35 or lower.',
    'The attack ends in the ED, the disease does not: leave with an inhaled steroid.',
  ],
  tools: ['asthma-run', 'pram-score', 'asthma-doses'],
  facts: [
    F('The words', '- Asthma: airways that swell, tighten and fill with mucus on and off, and mostly open again.\n- COPD: airflow that stays narrowed, after smoke or dust. Attack (exacerbation): more breathlessness, cough or sputum over less than 14 days.\n- SABA: short-acting beta-agonist, such as albuterol (salbutamol). SAMA: ipratropium.\n- ICS: inhaled corticosteroid. MART: one ICS-formoterol inhaler for both daily use and relief.\n- Peak flow: fastest breath out, as % of personal best or predicted.\n- PRAM: a 12-point score for children.\n- Silent chest: too little air moves to make a wheeze.', ['gina', 'rome', 'cps']),
    F('What narrows the tube, and what each drug does', 'Muscle spasm answers in minutes: albuterol, ipratropium, magnesium, epinephrine. Swelling and mucus answer in hours: steroid. That is why the first steroid belongs in the first hour. Air gets in more easily than out, so the chest overfills, breathing muscles flatten and tire, and CO2 climbs.', ['gina', 'mgchild']),
    F('How bad is it? Adults and teenagers', '- Mild: sentences, saturation 94% or more, peak flow over 70%.\n- Moderate: phrases, prefers to sit, uses neck muscles, rate up to 30, saturation 92% or more, peak flow 50 to 70%.\n- Severe: cannot finish a phrase, drink or lie down, rate over 30, saturation under 92%, peak flow under 50%, or a silent chest.\n- Life-threatening: drowsy, confused, blue or gray lips and gums.\nThe UK draws its lines lower: severe is a peak flow of 33 to 50%, and a normal CO2 is itself a life-threatening sign.', ['gina', 'ukadult'], { varies: true, updated: 'Updated 2026' }),
    F('How bad is it? Children: PRAM', '- Notch above the breastbone pulls in: 2.\n- Scalene muscles tighten: 2.\n- Air entry: normal 0, less at the bases 1, less at top and base 2, almost none 3.\n- Wheeze: none 0, breathing out 1, breathing in too 2, heard without a stethoscope or silent 3.\n- Saturation on air: 95% or more 0, 92 to 94% 1, under 92% 2.\nMild 0 to 3, moderate 4 to 7, severe 8 to 12. UK severe signs: pulse over 140 or rate over 40 from 1 to 5 years; over 125 or over 30 above 5 years.', ['cps', 'ukchild']),
    F('Albuterol and ipratropium', 'A spacer works as well as a nebulizer for most.\n- Child, nebulized: 0.15 mg/kg, at least 2.5 mg, at most 5 mg, every 20 minutes for 3 doses.\n- Child, spacer: 4 to 10 puffs of 90 mcg, one at a time (Canada: 5 under 20 kg, 10 from 20 kg).\n- Adult: 2.5 to 5 mg or 4 to 10 puffs every 20 minutes for 3 doses.\n- Severe: without a break, 0.5 mg/kg/h in a child (ceiling 10 to 20 mg/h by hospital), 10 to 15 mg/h in an adult.\n- Ipratropium with the first 3 doses: 250 mcg, or 500 mcg from 30 kg and in adults. Admissions fall by about a quarter; 16 children treated spare one bed. No gain after the ED.', ['msdtable', 'cps', 'childmn', 'ipraadult', 'iprachild'], { varies: true }),
    F('Steroid: which one, how much', 'By mouth is as good as by vein if the patient can swallow.\n- Child: dexamethasone 0.6 mg/kg, maximum 12 to 16 mg by hospital, 1 dose or 2 a day apart. Same relapse rate as 5 days of prednisone, with far less vomiting (risk ratio 0.29).\n- Or prednisone 1 to 2 mg/kg a day for 3 to 5 days, maximum 20 mg under 2 years, 30 mg from 3 to 5, 40 mg from 6.\n- Adult: prednisone 40 to 50 mg a day for 5 to 7 days. No taper.\n- Cannot swallow, child: methylprednisolone 1 to 2 mg/kg a day IV.', ['gina', 'msdtable', 'childmn', 'dexa'], { varies: true }),
    F('Magnesium by vein', 'For an attack still severe after the first hour, or life-threatening at the door.\n- Child: 50 mg/kg (range 40 to 75), maximum 2 g (Canada 2.5 g), over 20 minutes.\n- Adult: 2 g over 20 minutes. The 2 g in 50 mL bag holds 40 mg/mL.\nIt lowers pressure: keep a monitor on and a fluid bolus ready. Evidence: pooled adult trials give 7 fewer admissions per 100, but the largest (1,109 adults) found no clear gain. In children the effect looks larger, from only 115 patients. Nebulized magnesium does not cut admissions.', ['mgbag', 'cps', 'childmn', 'mg3', 'mgadult', 'mgchild', 'mgneb'], { varies: true }),
    F('When almost no air moves', '- Epinephrine in the thigh, 1 mg/mL: child 0.01 mg/kg up to 0.5 mg, adult 0.3 to 0.5 mg. First choice if this may be anaphylaxis.\n- Bilevel mask: may buy time in an awake patient. Five small trials (206 patients) cannot prove a benefit, and UK guidance advises against it once CO2 is high.\n- Heliox: not advised by the UK guideline.\n- Call the ICU at drowsiness, a rising CO2, or PRAM 8 or more after 1 to 2 hours. For the tube plan see Intubation. No calming drug to make a gasping patient quiet.', ['msdasthma', 'nivasthma', 'btsniv', 'ukadult', 'cps'], { varies: true }),
    F('A normal CO2 is bad news', 'A patient who breathes 34 times a minute should have a low CO2, near 30 to 35 mmHg. A value of 40 means the muscles are losing. You need no gas in a mild or moderate attack. Take a venous one if severe or not improving: 45 mmHg or less makes high CO2 unlikely, but in an attack anything near 40 already asks for a second look.', ['ukadult', 'ukchild', 'vco2']),
    F('Film and antibiotic: mostly no', 'No routine film, gas or antibiotic for asthma. Film if fever lasts, one side sounds different, there is chest pain, or no response to full treatment. Shifting plugs give patches that look like pneumonia and lead to needless antibiotics.', ['gina', 'cps']),
    F('Home or bed?', '- Home: mild signs (PRAM 3 or less, or peak flow over 70%) that hold 1 to 2 hours after the last albuterol, saturation 92% or more on air, someone at home.\n- Admit: needs oxygen, PRAM 4 or more at 4 to 6 hours after the steroid, or albuterol more often than every 4 hours.\n- Admit sooner: past ICU stay for asthma, recent steroid course, 12 or more albuterol canisters a year, food allergy, lives far away, no adult at home.', ['gina', 'cps']),
    F('Leave with an inhaled steroid', 'Albuterol alone is no longer an accepted plan: it hides swelling and raises the risk of death. From 12 years GINA prefers ICS-formoterol for both daily use and relief. From 6 to 11: ICS-formoterol both ways or a daily ICS inhaler. In adults on albuterol for relief, albuterol-budesonide (US label from 18 years, 2 puffs, at most 12 puffs a day) cut severe attacks by about a quarter (hazard ratio 0.74). Show the spacer, give a written plan, book a visit in 2 to 7 days.', ['gina', 'mandala', 'airsupra'], { updated: 'Updated 2026' }),
    F('COPD attack: five jobs', '- Oxygen: 88 to 92%. In patients with proven COPD, titrated oxygen gave 2% deaths against 9% with high flow.\n- Bronchodilators: albuterol 2.5 to 5 mg with ipratropium 500 mcg.\n- Prednisone 40 mg for 5 days: as good as 14 days (new attack 37% against 38%).\n- Antibiotic 5 days if sputum turns purulent: amoxicillin-clavulanate, azithromycin or doxycycline.\n- Gas. No theophylline.\nThen look for pneumonia, a collapsed lung, heart failure, a rhythm problem and an embolus.', ['austin', 'gold', 'reduce', 'msdcopd', 'rome'], { updated: 'Updated 2026' }),
    F('COPD: when to start the mask', 'Bilevel at pH 7.35 or lower with a raised CO2 after an hour of good treatment. Start near 15 over 3 to 5 cmH2O and climb to 20 to 30 within half an hour. It halves deaths (risk ratio 0.54; 12 patients treated save one) and cuts intubation by two thirds. Repeat the gas at 1 hour: a better pH and a slower rate predict success. High-flow cannula is a second choice in mild acidosis only (pH above 7.25) with a mask ready. A sleepy patient from CO2 can still try it, closely watched.', ['btsniv', 'nivcopd', 'ats2026'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Hearing less wheeze and writing "improved" in a patient who is falling asleep.',
    'A CO2 of 42 marked normal in a man breathing 36 times a minute.',
    'Steroid ordered at hour three, after "seeing how he does".',
    'Discharge with a new albuterol inhaler and no inhaled steroid.',
    'Oxygen by reservoir mask for a COPD patient at 91%.',
    'Amoxicillin for a patch on the film of a child who has asthma and no fever.',
  ],
};
const asthmaQ: Question[] = [
  Q('asthma-copd', 1, 'A 16-year-old has wheezed since noon. Rate 36, single words, peak flow 38%. Venous gas: pH 7.36, PaCO2 41. The nurse says the gas is fine. Your reading?', ['Fine: move him to a chair', 'He is tiring: call the ICU', 'Panic: slow breathing drill', 'Lab error: repeat in 2 hours'], 1, 'At 36 breaths a minute CO2 should be near 30. A value of 41 means the muscles no longer keep up, and the UK guideline lists a normal CO2 as life-threatening. Panic would give a low CO2 and a clear chest. Waiting 2 hours risks arrest.', ['ukadult', 'gina']),
  Q('asthma-copd', 2, 'A 5-year-old, 18 kg, has PRAM 9. After three rounds of albuterol and ipratropium plus dexamethasone she is still at 8. What next?', ['A second dose of dexamethasone now', 'Amoxicillin for 5 days', 'Magnesium 900 mg IV over 20 minutes', 'Nebulized magnesium, three doses in the next hour'], 2, 'Still severe after the first hour: magnesium 50 mg/kg x 18 kg = 900 mg by vein, with a pressure cuff and fluid at hand. The first steroid needs hours, so a second adds nothing now. Nebulized magnesium did not lower admissions in 816 children, and nothing here suggests bacteria.', ['cps', 'childmn', 'mgneb']),
  Q('asthma-copd', 3, 'Three hours after treatment an 8-year-old has PRAM 2, saturation 96%, last albuterol 2 hours ago. Before today he used only albuterol, eight canisters this year. Best discharge drugs?', ['Albuterol refill with a spacer and a mask', 'Steroid course and an inhaler with ICS', 'Albuterol syrup and a cough drug for the night', 'Azithromycin and albuterol'], 1, 'He meets the criteria for home, but albuterol alone leaves the swelling untreated. He needs the rest of the steroid course and a controller that holds an inhaled steroid. Syrup works less well with more tremor, and an antibiotic is not part of a plain attack.', ['gina', 'cps']),
  Q('asthma-copd', 4, 'A 71-year-old with COPD arrives on a reservoir mask at 99%. He is drowsy. pH 7.24, PaCO2 78, bicarbonate 32. First two moves?', ['Take off all oxygen and repeat the gas in an hour', 'Keep 99% and give fluids', 'Venturi mask to 88 to 92%, then bilevel', 'Aminophylline by vein, then a CT of the head'], 2, 'Too much oxygen worsened matching of air and blood and raised CO2. Titrate down to 88 to 92%, never to nothing, because sudden withdrawal drops him into deep hypoxemia. pH 7.24 with high CO2 is the indication for bilevel, which about halves deaths. Methylxanthines are not recommended.', ['austin', 'btsniv', 'nivcopd', 'gold']),
  Q('asthma-copd', 5, 'Which finding in an asthma attack should worry you most?', ['Loud wheeze on both sides, in and out', 'Pulse of 124 after albuterol', 'Hardly any breath sound, sleepy', 'Peak flow of 58%'], 2, 'A silent chest with drowsiness is acutely life-threatening: almost no air moves. Loud wheeze shows flow. A fast pulse is expected from both the attack and the drug, and 58% is a moderate attack.', ['gina']),
  Q('asthma-copd', 6, 'A 62-year-old with COPD coughs more, with white sputum as always. Afebrile, pH 7.40, film clear. She gets albuterol and ipratropium. What else?', ['Prednisone 40 mg for 5 days', 'Prednisone for 14 days', 'Azithromycin for 10 days', 'Bilevel mask overnight'], 0, 'Five days of prednisone did as well as 14 for the next attack (37% against 38%). Antibiotics are for purulent sputum or signs of infection, and then for 5 days. The mask is for pH 7.35 or lower with a high CO2.', ['reduce', 'gold']),
  Q('asthma-copd', 7, 'A 13-year-old, 48 kg, wheezes 10 minutes after a cashew cookie. Lips swollen, one vomit, saturation 91%. What first?', ['Albuterol 5 mg nebulized with ipratropium', 'Prednisone 40 mg by mouth', 'Magnesium 2 g by vein over 20 minutes', 'Epinephrine 0.48 mg in the thigh'], 3, 'Wheeze with swelling and vomiting after a food is anaphylaxis, and epinephrine comes first: 0.01 mg/kg up to 0.5 mg. Albuterol helps the wheeze but not the swelling or the pressure. Steroid and magnesium do nothing in the minutes that count.', ['gina', 'msdasthma']),
];
const asthmaC = C('asthma-copd', [
  ['PRAM: five items', 'Notch 0/2, scalene 0/2, air entry 0 to 3, wheeze 0 to 3, saturation 0 to 2. Mild 0-3, moderate 4-7, severe 8-12.'],
  ['Silent chest', 'Too little air moves to make a wheeze. Life-threatening.'],
  ['Albuterol for a child, nebulized', '0.15 mg/kg, 2.5 to 5 mg, every 20 minutes for 3 doses.'],
  ['Ipratropium: dose and when', '250 mcg, or 500 mcg from 30 kg, with the first 3 albuterol doses only.'],
  ['Dexamethasone in a child\'s attack', '0.6 mg/kg by mouth, maximum 12 to 16 mg, 1 or 2 doses.'],
  ['Magnesium in a severe attack', '50 mg/kg IV over 20 minutes, maximum 2 g. Adult 2 g. Watch the pressure.'],
  ['CO2 of 40 during a severe attack', 'Warning: it should be low. The patient is tiring.'],
  ['Oxygen target: asthma, COPD', 'Asthma 92 to 95% (UK 94 to 98%). COPD 88 to 92%.'],
  ['Bilevel mask in COPD: when', 'pH 7.35 or lower with raised CO2 after first treatment. Deaths RR 0.54.'],
  ['MART', 'One ICS-formoterol inhaler for daily use and relief. GINA\'s first choice from 12 years.'],
]);
const asthmaCases: CaseFile[] = [
  { id: 'case-asthma-copd-1', topic: 'asthma-copd', title: 'Twenty kilos, single words', setting: 'Children\'s ED, 7 pm. Amara, 6 years, 20 kg, dark brown skin, wheezing since the afternoon.', src: ['sb-cps', 'sb-gina', 'sb-childmn', 'sb-msdtable', 'sb-mgbag'], takeaway: 'Front-load the first hour, score again, add magnesium if still severe, and send home on a controller.',
    steps: [
      { prompt: 'She leans forward. The notch above the breastbone pulls in and her scalene muscles tighten. Less air at the bases, wheeze both in and out.', data: data([['SpO2', '91% on air', 'low'], ['RR', '46', 'high'], ['HR', '148', 'high'], ['Gums', 'dusky']]), choices: [
        { text: 'PRAM 5, moderate', feedback: 'Count again: notch 2, scalene 2, air entry 1, wheeze 2, saturation 2.' },
        { text: 'PRAM 9, severe', correct: true, feedback: 'Right. 2 + 2 + 1 + 2 + 2 = 9. On dark skin, gums and tongue show the blue-gray color best.' },
        { text: 'PRAM 12, stop scoring and intubate', feedback: 'She is awake and moves air. Treat hard first.' },
      ] },
      { prompt: 'What goes in during the first hour?', choices: [
        { text: 'Albuterol once by spacer, then wait an hour and score her again before any other drug', feedback: 'One dose is a plan for a mild attack.' },
        { text: 'Oxygen, three rounds of albuterol 5 mg + ipratropium 250 mcg, dexamethasone 12 mg', correct: true, feedback: 'Right. 0.15 x 20 = 3 mg is the least; severe attacks get up to 5 mg. 0.6 x 20 = 12 mg of dexamethasone by mouth.' },
        { text: 'Azithromycin and a chest film', feedback: 'Neither opens an airway. Film only if something does not fit.' },
      ] },
      { prompt: 'At 70 minutes PRAM is still 8. She is awake.', choices: [
        { text: 'Magnesium 1,000 mg IV over 20 minutes', correct: true, feedback: 'Right. 50 mg/kg x 20 kg = 1,000 mg, that is 25 mL of the 40 mg/mL bag. Monitor on, fluid bolus ready.' },
        { text: 'Magnesium 2,000 mg IV push', feedback: 'That is 100 mg/kg, and as a push it can drop the pressure and stop the breathing.' },
        { text: 'A drug to calm her, since she fights the mask', feedback: 'She is restless from lack of air. A calming drug can stop her breathing.' },
      ] },
      { prompt: 'The pressure falls to 78/40 during the drip. PRAM is now 5.', choices: [
        { text: 'Stop all treatment and give epinephrine by vein', feedback: 'The cause is known and mild. Deal with it step by step.' },
        { text: 'Go on, this is normal for 6 years', feedback: 'The lower limit at 6 years is 70 + 2 x 6 = 82 systolic.' },
        { text: 'Pause the drip and give 10 mL/kg of saline', correct: true, feedback: 'Right. Magnesium opens blood vessels, and she is dry from hours of fast breathing.' },
      ] },
      { prompt: 'Five hours in: PRAM 2 for two hours, 96% on air, eats toast.', choices: [
        { text: 'Admit: every child who had magnesium by vein needs a night in the hospital with a monitor', feedback: 'Magnesium alone is no reason to stay if she has been mild for long enough.' },
        { text: 'Home with albuterol as needed', feedback: 'Albuterol alone is the plan that brought her here.' },
        { text: 'Home: second dexamethasone dose, an ICS inhaler, spacer lesson, visit in 2 to 5 days', correct: true, feedback: 'Right. Mild for more than an hour or two after the last dose, over 92% on air, and a controller in hand.' },
      ] },
    ] },
  { id: 'case-asthma-copd-2', topic: 'asthma-copd', title: 'Ninety-nine percent', setting: 'Mrs. Alvarez, 69, light brown skin, COPD. Four days of green sputum. She arrives on a reservoir mask at 15 L/min.', src: ['sb-austin', 'sb-btsniv', 'sb-nivcopd', 'sb-gold', 'sb-reduce'], takeaway: 'Titrate the oxygen, read the pH, start the mask early and repeat the gas in an hour.',
    steps: [
      { prompt: 'She answers slowly and her hands flap.', data: data([['SpO2', '99%', 'high'], ['RR', '30', 'high'], ['pH', '7.26', 'low'], ['PaCO2', '74 mmHg', 'high'], ['Bicarbonate', '32', 'high']]), choices: [
        { text: 'Venturi 24 to 28%, aim at 88 to 92%', correct: true, feedback: 'Right. Lower the oxygen in steps and keep it on. Deaths fell from 9% to 2% in proven COPD with this target.' },
        { text: 'Leave the mask: a high number is safe', feedback: 'High oxygen raises CO2 further, mainly by sending blood to badly aired lung.' },
        { text: 'Take oxygen off completely', feedback: 'She would drop into deep hypoxemia within minutes, while the CO2 is still there.' },
      ] },
      { prompt: 'What does the bicarbonate of 32 tell you?', choices: [
        { text: 'Lab error', feedback: 'It fits a pattern. Work it out.' },
        { text: 'All of the CO2 rise is new, from today', feedback: 'A new rise of 34 mmHg would lift bicarbonate only to about 27.' },
        { text: 'Old retention with a new rise on top', correct: true, feedback: 'Right. The kidneys had weeks to raise it, but the pH of 7.26 shows a new, uncompensated rise.' },
      ] },
      { prompt: 'She has had albuterol with ipratropium and prednisone 40 mg. pH is still 7.26 at one hour.', choices: [
        { text: 'High-flow cannula instead of any mask', feedback: 'A second choice, and only in mild acidosis with a mask at hand.' },
        { text: 'Bilevel mask, 15 over 4, and climb', correct: true, feedback: 'Right. Go up to 20 to 30 within half an hour as she tolerates. First check the film or ultrasound for a collapsed lung.' },
        { text: 'Aminophylline drip', feedback: 'Not recommended: side effects without a clear gain.' },
      ] },
      { prompt: 'One hour on the mask: rate 22, pH 7.33, awake. Green sputum, no pneumonia on the film.', choices: [
        { text: 'Antibiotic and prednisone, 5 days each; mask through the first day', correct: true, feedback: 'Right. A slower rate and a better pH predict success. Five days is enough for both drugs.' },
        { text: 'Prednisone for 14 days', feedback: 'No fewer new attacks with 14 days, only more steroid.' },
        { text: 'Mask off now that she is better, then a ward bed without a monitor', feedback: 'She is better because of the mask. Keep it most of the first 24 hours.' },
      ] },
    ] },
];

/* ───────── 3. pneumonia ───────── */
const pneumoniaT: Topic = {
  id: 'pneumonia', name: 'Pneumonia', short: 'Pneumonia', pillar: 'chest', hue: 25, icon: 'Bug',
  oneLiner: 'Prove it, grade it, place it, then the narrowest drug for the shortest course that works.',
  bigIdeas: [
    'Pneumonia needs two things: signs of infection in the chest and a new shadow on film or ultrasound. A well child is the exception: treat on the exam.',
    'Severity decides place and drug. CURB-65 and PSI predict death; the ATS/IDSA minor criteria find who needs the ICU.',
    'Scores lean on age: they undercall the sick young patient.',
    'Under 5 years most pneumonia is viral. Wheeze and a runny nose argue against antibiotics.',
    'Three to five days cure most patients who are stable. Steroids only in severe disease that is not influenza.',
  ],
  tools: ['film-reader', 'cap-site', 'cap-child'],
  facts: [
    F('The words', '- Pneumonia: infection of the air spaces.\n- Community-acquired (CAP): caught outside the hospital. Hospital-acquired (HAP): starts 48 hours or more after admission. Ventilator-associated: more than 48 hours after a breathing tube.\n- Lobar: fills one lobe. Consolidation: air spaces filled with fluid or pus, white on film.\n- Air bronchogram: dark air tubes seen inside the white.\n- Silhouette sign: a border disappears when the lung beside it turns white.\n- Parapneumonic effusion: fluid beside a pneumonia. Empyema: pus in the pleura.\n- Aspiration pneumonitis: acid burn of the lung, not infection.', ['ats2019', 'hap', 'silhouette', 'bts2023']),
    F('Film or ultrasound', 'In 11 studies with 939 adults, lung ultrasound found 95% of pneumonias and the film 70%; the 2025 US guideline accepts ultrasound in trained hands. Which border is lost names the lobe:\n- right heart border: middle lobe\n- left heart border: lingula\n- diaphragm: lower lobe\nLook behind the heart. A dry or very early patient can have a clear film: treat the patient and repeat, or scan.', ['ats2025', 'silhouette'], { updated: 'Updated 2025' }),
    F('Which germ', 'Adults in hospital: no germ found in 62%, a virus in 23%, a bacterium in 11%. Children in hospital: a virus in 66%, a bacterium in 8%. RSV in 37% under 5 years against 8% above; Mycoplasma in 19% from 5 years against 3% below. Test for influenza and SARS-CoV-2 in season, since both have a drug and change isolation.', ['epickids', 'ats2019', 'flu']),
    F('CURB-65', 'One point each:\n- Confusion, new\n- Urea: BUN over 19 mg/dL (urea over 7 mmol/L)\n- Respiratory rate 30 or more\n- Blood pressure: systolic under 90 or diastolic 60 or lower\n- Age 65 or more\nDeaths at 30 days for 0 to 5 points: 0.7, 2.1, 9.2, 14.5, 40 and 57%. Made for adults with community pneumonia. It says nothing about oxygen, and it was never made for hospital-acquired pneumonia.', ['curb']),
    F('Pneumonia Severity Index (PSI)', 'Age in years (women minus 10) plus points for nursing home, cancer, liver, heart, brain and kidney disease, vital signs, pH, BUN, sodium, glucose, hematocrit, oxygen and effusion. Class I: 50 or younger with no listed illness or vital sign. II up to 70 points, III 71 to 90, IV 91 to 130, V above 130.\nDeaths: I to III under 3%, IV about 9%, V about 29%. US guidance prefers it to CURB-65 for the question of admission. It was built to find who may go home, so it misses the young patient who is crashing.', ['psi', 'psitable', 'ats2019'], { varies: true }),
    F('Severe pneumonia: ICU question', 'One major: vasopressors for shock, or a ventilator. Or three minor:\n- rate 30 or more; PaO2/FiO2 250 or less; more than one lobe\n- confusion; BUN 20 or more\n- white cells under 4,000; platelets under 100,000\n- below 36 °C; low pressure that needs a lot of fluid\nThen: blood and sputum cultures, urine antigens for pneumococcus and Legionella, two drugs, and a high-dependency bed.', ['ats2019']),
    F('Adult drugs and doses', '- Home, healthy: amoxicillin 1 g three times a day, or doxycycline 100 mg twice a day.\n- Home, with heart, lung, liver, kidney disease, diabetes, alcohol or cancer: amoxicillin-clavulanate 875/125 mg twice a day plus azithromycin 500 mg then 250 mg, or plus doxycycline. Or levofloxacin 750 mg a day.\n- Ward: ceftriaxone 1 to 2 g IV a day plus azithromycin 500 mg. Or levofloxacin alone.\n- ICU: ceftriaxone 2 g plus azithromycin, or plus levofloxacin.\n- MRSA or Pseudomonas grown from the airway before: cover it from the start.', ['ats2019']),
    F('How long, and a virus test that is positive', 'Stable means: 37.8 °C (100 °F) or less, pulse under 100, rate under 24, systolic 90 or more, saturation 90% or more, clear mind. Stable patients at home or on the ward: under 5 days, never less than 3. Severe: 5 days or more. A healthy outpatient with a positive viral test: the 2025 guideline suggests no antibiotic. With other illness or in hospital: still give it.', ['ats2025'], { updated: 'Updated 2025' }),
    F('Steroids: severe only', 'In CAPE COD, hydrocortisone 200 mg a day, started within 24 hours of severe pneumonia, lowered 28-day deaths from 11.9% to 6.2%. It left out influenza, aspiration and septic shock at the start. The 2025 US guideline suggests steroids in severe disease, says no in non-severe disease, and excludes influenza.', ['capecod', 'ats2025'], { updated: 'Updated 2025' }),
    F('Children: who stays', 'Admit: saturation under 90%, distress, a likely bacterial pneumonia under 3 to 6 months, toxic look, suspected MRSA, vomits the drug, or no safe follow-up. ICU: needs mask or tube ventilation, under 92% on half oxygen, poor circulation, drowsy. A well child needs no film, no blood culture, no blood count. Film if hypoxic, in distress, or not better after 48 to 72 hours of treatment.', ['pids']),
    F('Children: drugs and doses', '- Under 5 with wheeze and a cold: likely viral, no antibiotic.\n- Home: amoxicillin 90 mg/kg a day in 2 doses, at most 4 g a day, for 5 days. Cure was 89% with 5 days and 91% with 10 in SAFER; 3 days did as well as 7 in the UK trial.\n- From 5 years with a slow start and headache: add azithromycin 10 mg/kg (at most 500 mg), then 5 mg/kg (at most 250 mg) for 4 days.\n- Admitted, vaccinated: ampicillin 150 to 200 mg/kg a day in 4 doses. Not vaccinated: ceftriaxone 50 to 100 mg/kg a day.\n- Older guidance says 10 days; the 2026 update did not touch this.', ['pids', 'safer', 'scout', 'capit'], { varies: true }),
    F('Influenza with pneumonia', 'Oseltamivir at once, without waiting for the test, in anyone admitted, very ill or at high risk, which includes every child under 5. Adult 75 mg twice a day for 5 days. Child from 1 year: 30 mg up to 15 kg, 45 mg to 23 kg, 60 mg to 40 kg, then 75 mg. Under 1 year 3 mg/kg. In December 2026 CDC put its advice for critically ill patients under review after a trial found no gain and possible harm. Worse again after getting better: think Staphylococcus or pneumococcus on top.', ['flu'], { updated: 'Updated Dec 2026' }),
    F('Three special pneumonias', '- Hospital-acquired: piperacillin-tazobactam 4.5 g every 6 hours or cefepime 2 g every 8; add MRSA cover after IV antibiotics in the last 90 days, in shock, or by local rates. Seven days.\n- Aspiration: no extra drug for anaerobes unless there is an abscess or empyema. A chemical burn clears in 24 to 48 hours without antibiotics.\n- Sickle cell disease, new shadow with fever, pain, cough or low oxygen: acute chest syndrome. Ceftriaxone 75 mg/kg (at most 2 g) plus azithromycin 10 mg/kg (at most 500 mg), oxygen above 94%, spirometer every 2 hours awake, pain control, early hematology and transfusion.', ['hap', 'ats2019', 'acs']),
    F('Fluid beside it, and the tuberculosis mask', 'Fluid that is more than a sliver: ultrasound. Adult: tap it. pH 7.20 or lower, glucose under 60 mg/dL or pus needs a tube of 14 Fr or less. Child: large, purulent, or moderate with distress needs a tube of 12 Fr or less with alteplase in the chest.\nCough of 3 weeks or more, blood, weight loss, night sweats or time in a high-TB country: surgical mask on the patient, airborne isolation room, N95 on staff, three sputum samples.', ['bts2023', 'pids2026', 'tb'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'CURB-65 of 1 in a 28-year-old with four sick lobes, sent to the ward.',
    'CURB-65 used for a pneumonia that began on hospital day 4.',
    'Reading the film without looking behind the heart.',
    'Amoxicillin for the wheezing 18-month-old with RSV.',
    'Ten days of antibiotic because the packet holds ten.',
    'Clindamycin or metronidazole added by habit after every choking fit.',
  ],
};
const pneumoniaQ: Question[] = [
  Q('pneumonia', 1, 'A 29-year-old, well until yesterday: rate 34, BP 102/58, SpO2 87%, BUN 24, white patches in three lobes, PaO2/FiO2 190. PSI class is low. Where should he go?', ['Home with amoxicillin', 'Observation unit for 12 hours', 'Ward, one antibiotic', 'ICU or step-up bed'], 3, 'He has four minor criteria: rate 30 or more, PaO2/FiO2 under 250, more than one lobe, BUN 20 or more. Three make severe pneumonia. PSI is low only because he is young. A ward bed or shorter stay relies on a score that was built to find low-risk patients, not to triage the ICU.', ['ats2019', 'psi']),
  Q('pneumonia', 2, 'A 20-month-old has a runny nose, wheeze on both sides, 38.4 °C (101.1 °F), SpO2 94%, and drinks. RSV test positive. A resident hears crackles and wants amoxicillin. Best answer?', ['No antibiotic; fluids and a return plan', 'Amoxicillin 90 mg/kg a day for 5 days, then review', 'Azithromycin for 5 days', 'Chest film and blood count, then decide'], 0, 'Under 5 years with wheeze and a cold, a virus is the rule, and bacteria were found in only 8% of admitted children. Amoxicillin adds side effects without a target. Mycoplasma is rare at this age, and a film is not needed in a child who can go home.', ['pids', 'epickids']),
  Q('pneumonia', 3, 'On a film the right heart border has vanished while the right diaphragm is sharp. Which part is solid?', ['Right lower lobe', 'Right middle lobe', 'Right upper lobe', 'None: this is pleural fluid'], 1, 'The middle lobe touches the right heart border, so white lung there wipes it out. A lower lobe pneumonia hides the diaphragm and leaves the heart border sharp. The upper lobe touches the upper mediastinum, and fluid hides the angle and the diaphragm.', ['silhouette']),
  Q('pneumonia', 4, 'A 58-year-old on the ward for pneumonia, day 3 of ceftriaxone and azithromycin: 37.1 °C, pulse 84, rate 18, 118/70, 95% on air, eats. What next?', ['Ten days in total', 'Change to levofloxacin for 7 days', 'Hydrocortisone for 5 days', 'Plan to stop before day 5'], 3, 'He meets every stability sign on day 3. The 2025 guideline suggests less than 5 days, with 3 as the minimum. Longer courses bring more harm than cure, a switch has no reason, and steroids are advised against in non-severe pneumonia.', ['ats2025']),
  Q('pneumonia', 5, 'A 7-year-old, 24 kg, vaccinated, has fever and crackles at one base. SpO2 96%, drinks well. Correct prescription?', ['Amoxicillin 1,080 mg twice a day for 5 days', 'Amoxicillin 360 mg twice a day for 10 days', 'Ceftriaxone 1,200 mg IV now and a bed for the night', 'Cefdinir 300 mg once a day'], 0, '90 mg/kg x 24 kg = 2,160 mg a day, or 1,080 mg twice a day. Five days cured as many as ten in SAFER. 360 mg is 30 mg/kg a day, too little for less sensitive pneumococci. Nothing asks for a bed or an injection, and oral cephalosporins cover pneumococcus less well.', ['pids', 'safer']),
  Q('pneumonia', 6, 'A 66-year-old with severe pneumonia, no shock, is moving to the ICU. Influenza A test is positive. Which add-on should be left out?', ['Oseltamivir', 'Hydrocortisone', 'Two sets of blood cultures', 'Azithromycin'], 1, 'The steroid advice for severe pneumonia excludes influenza, and influenza was an exclusion in CAPE COD. The antiviral remains standard for admitted patients, though CDC is reviewing it for the critically ill. Cultures and a macrolide belong to severe pneumonia.', ['ats2025', 'capecod', 'flu']),
  Q('pneumonia', 7, 'A 17-year-old with sickle cell disease, admitted for back pain, has 38.6 °C, SpO2 90% and a new shadow at the left base. Best plan?', ['Amoxicillin by mouth, home tomorrow if the fever settles', 'Two liters of saline quickly', 'Ceftriaxone, azithromycin, oxygen, hematology now', 'Furosemide and repeat film'], 2, 'A new shadow with fever and low oxygen in sickle cell disease is acute chest syndrome. It gets two antibiotics, oxygen above 94%, a spirometer, pain control and early talk about transfusion. Fast fluids can flood the lungs. Going home or treating heart failure misses it.', ['acs']),
];
const pneumoniaC = C('pneumonia', [
  ['CURB-65 items', 'Confusion; BUN over 19 mg/dL; rate 30 or more; systolic under 90 or diastolic 60 or less; age 65 or more.'],
  ['CURB-65 score 3: 30-day deaths', 'About 14.5% in the derivation cohort.'],
  ['PSI class I', '50 or younger, no listed illness, no listed abnormal vital sign.'],
  ['Severe CAP', 'One major (vasopressor, ventilator) or three of nine minor criteria.'],
  ['Silhouette sign: left heart border lost', 'Lingula.'],
  ['Shortest course for stable CAP in adults', '3 days, and under 5 (2025). Severe: 5 or more.'],
  ['Amoxicillin in child pneumonia', '90 mg/kg a day in 2 doses, at most 4 g a day, 5 days.'],
  ['Hospital-acquired pneumonia', 'Begins 48 hours or more after admission. CURB-65 does not apply.'],
  ['Hydrocortisone in severe CAP', '200 mg a day within 24 hours. Not in influenza.'],
  ['Suspected tuberculosis at the door', 'Surgical mask on the patient, airborne room, N95 on staff.'],
]);
const pneumoniaCases: CaseFile[] = [
  { id: 'case-pneumonia-1', topic: 'pneumonia', title: 'The scores say low risk', setting: 'Jonas, 31, light skin, teacher. Two days of chills. The triage note says CURB-65 of 1.', src: ['sb-ats2019', 'sb-ats2025', 'sb-capecod', 'sb-psi'], takeaway: 'Count minor criteria in every sick adult under 50. Age hides them from the scores.',
    steps: [
      { prompt: 'He is tired but answers clearly.', data: data([['RR', '36', 'high'], ['HR', '122', 'high'], ['BP', '108/66'], ['SpO2', '86% on air', 'low'], ['Temperature', '39.6 °C (103.3 °F)', 'high'], ['BUN', '23 mg/dL', 'high'], ['Film', 'right lower and left lower lobes']]), choices: [
        { text: 'CURB-65 is low: tablets, home, and a visit in two days', feedback: 'At 86% on air no score sends anyone home. CURB-65 never asks for oxygen.' },
        { text: 'Severe: rate, two lobes, BUN, and probably PaO2/FiO2', correct: true, feedback: 'Right. Three minor criteria are enough, and a gas will likely add a fourth. The triage note was wrong too: rate and BUN make CURB-65 2.' },
        { text: 'Moderate: ward with one drug', feedback: 'Three minor criteria put him in the severe group.' },
      ] },
      { prompt: 'Which first drugs?', choices: [
        { text: 'Ceftriaxone 2 g IV and azithromycin 500 mg', correct: true, feedback: 'Right. Severe pneumonia gets a beta-lactam plus a macrolide or a respiratory fluoroquinolone.' },
        { text: 'Vancomycin and piperacillin-tazobactam, both IV', feedback: 'No past MRSA or Pseudomonas and no recent hospital stay with IV drugs. Wider is not better.' },
        { text: 'Doxycycline by mouth', feedback: 'One oral drug is for well outpatients.' },
      ] },
      { prompt: 'He needs 50% oxygen by high-flow cannula. Flu and COVID tests are negative. It has been 5 hours.', choices: [
        { text: 'No steroid: it feeds infection', feedback: 'True in non-severe disease, where it does not help. In severe disease deaths fell.' },
        { text: 'Hydrocortisone 200 mg a day', correct: true, feedback: 'Right. Start within 24 hours. In the trial 28-day deaths were 6.2% against 11.9%.' },
        { text: 'Dexamethasone 6 mg for 10 days', feedback: 'That is the COVID-19 regimen.' },
      ] },
      { prompt: 'Day 2 in the ICU, more pain on the left. Ultrasound: 4 cm of fluid with strands.', choices: [
        { text: 'Add metronidazole and wait', feedback: 'Strands in fluid need a sample and often a drain. A drug alone does not reach pus.' },
        { text: 'Repeat the film in a week', feedback: 'Infected fluid sets into a peel within days.' },
        { text: 'Tap it now; drain if pH is 7.20 or lower, or pus', correct: true, feedback: 'Right. A 14 Fr tube or smaller is enough.' },
      ] },
    ] },
  { id: 'case-pneumonia-2', topic: 'pneumonia', title: 'Leila breathes fast', setting: 'Clinic next to the ED, January. Leila, 3 years, 14 kg, light brown skin, missed her vaccines after a move.', src: ['sb-pids', 'sb-pids2026', 'sb-flu', 'sb-safer'], takeaway: 'Count the breaths, ask about vaccines, and let oxygen and effort choose the place.',
    steps: [
      { prompt: 'Fever for three days, wet cough, no wheeze, no runny nose. She sits quietly.', data: data([['RR', '54 counted over a minute', 'high'], ['SpO2', '88% on air', 'low'], ['Temperature', '39.8 °C (103.6 °F)', 'high'], ['Right base', 'dull, quiet']]), choices: [
        { text: 'Home with amoxicillin, 88% is close to normal', feedback: 'Under 90% is a clear reason to admit.' },
        { text: 'Admit, oxygen, film and ultrasound', correct: true, feedback: 'Right. Over 40 breaths is fast at 3 years, saturation is under 90%, and a dull base may be fluid.' },
        { text: 'Bronchiolitis: suction and wait', feedback: 'She is 3, has no wheeze and no cold.' },
      ] },
      { prompt: 'Which first antibiotic?', choices: [
        { text: 'Ampicillin 700 mg IV every 6 hours for 5 days', feedback: 'The right drug for a vaccinated child. Hers are missing, so Hib and resistant pneumococci are in play.' },
        { text: 'Azithromycin 140 mg alone', feedback: 'Mycoplasma is uncommon at 3, and pneumococci are often resistant.' },
        { text: 'Ceftriaxone 700 to 1,400 mg IV a day', correct: true, feedback: 'Right. 50 to 100 mg/kg x 14 kg. Add cover for MRSA if she is toxic or has skin boils.' },
      ] },
      { prompt: 'Ultrasound shows a moderate layer of fluid. She is at 95% on 2 L with mild effort.', choices: [
        { text: 'Surgery today, since fluid never clears with antibiotics alone', feedback: 'A tube with a clot-dissolving drug does as well as a first operation.' },
        { text: 'CT to measure it before anyone decides on a drain', feedback: 'Ultrasound shows fluid and strands better and without radiation.' },
        { text: 'Antibiotic, call the pediatric team, drain if distress grows', correct: true, feedback: 'Right. The 2026 update: drain when moderate with distress, large, or pus. Tube 12 Fr or less.' },
      ] },
      { prompt: 'The influenza A test comes back positive.', choices: [
        { text: 'Add oseltamivir 30 mg twice a day', correct: true, feedback: 'Right. Up to 15 kg the dose is 30 mg. She is under 5 and admitted, so she gets it even after day 2. Keep the antibiotic: fluid means bacteria on top.' },
        { text: 'Stop ceftriaxone, it was the flu', feedback: 'Influenza opens the door for pneumococcus and Staphylococcus. The dull base says bacteria.' },
        { text: 'Too late for an antiviral after 48 hours', feedback: 'That limit is for healthy outpatients. Admitted children are treated at any time.' },
      ] },
    ] },
];

/* ───────── 4. pneumothorax and pleural fluid ───────── */
const ptxT: Topic = {
  id: 'pneumothorax', name: 'Collapsed lung and pleural fluid', short: 'Pneumothorax', pillar: 'chest', hue: 260, icon: 'Layers',
  oneLiner: 'Tension is treated on the exam. Everything else starts with one question: how is the patient, not how big is the air.',
  bigIdeas: [
    'Shock plus a silent side: open that side now, film later.',
    'A stable, comfortable first collapse in a healthy lung can be watched, even when it is large.',
    'Lung disease, age 50 with heavy smoking, blood, low oxygen or both sides change the plan: drain and admit.',
    'A needle fails when it is shorter than the wall. Side site, longer needle, or a finger.',
    'Small tubes work: 14 Fr for most air and fluid in adults, with much less pain.',
    'Test new one-sided fluid. pH decides the drain.',
  ],
  tools: ['tension-sim', 'ptx-planner', 'sites-and-tubes'],
  facts: [
    F('The words', '- Pleura: two thin layers around the lung with 10 to 20 mL of fluid between them.\n- Pneumothorax: air between the layers.\n- Primary spontaneous: no injury and no known lung disease. Secondary: with lung disease, most often COPD.\n- Traumatic: after injury or a procedure.\n- Tension: air enters by a one-way valve, pressure rises, blood cannot return to the heart.\n- Effusion: fluid. Hemothorax: blood. Empyema: pus. Chylothorax: milky lymph.\n- Exudate: protein-rich fluid from a sick pleura. Transudate: thin fluid from pressure or low protein.', ['breathe', 'effusion', 'tension']),
    F('Tension looks different on a ventilator', 'A patient who breathes alone keeps the pressure up for a long time: distress, fast pulse, falling saturation, a silent drum-like side. Low pressure comes last. On a ventilator, pressure falls within minutes: the odds of low pressure were 13 times higher and of arrest 18 times higher in a review of 183 cases. A sudden drop after a breathing tube or during bagging: listen to both sides first. Shifted windpipe and full neck veins are late.', ['roberts', 'tension']),
    F('Let the air out: adults', '- Finger thoracostomy at the 4th or 5th space in front of the midaxillary line, or\n- 14 to 16 gauge needle: same place, or 2nd space at the midclavicular line. 5 cm for a slim adult, 8 cm for a large one.\nOn CT, a 5 cm needle would miss in 42.5% at the front and 16.7% at the side. In pooled studies one needle in three did not reach the pleura. On the left side a long needle at the side can reach the heart. After any needle: tube at once.', ['inaba', 'needlemeta', 'tension'], { varies: true }),
    F('Let the air out: children', 'A CT study advises the 4th space at the anterior axillary line:\n- infant: 22 gauge, 2.5 cm\n- 5 years: 20 gauge, 3.2 cm\n- 10 years: 18 gauge, 4.5 cm\nSome hospitals still use the 2nd space and larger needles. Newborn: a light on the chest wall glows on the side of the air; in collapse use a 23 to 25 gauge needle or an 18 to 20 gauge catheter and do not wait for the film. Many newborns with a small leak need no tube.', ['childneedle', 'rch', 'newborn'], { varies: true }),
    F('Find it: ultrasound, film, CT', 'In injured patients ultrasound found 91% (specificity 99%), a supine film 47%. On a supine film look for a deep, dark angle beside the diaphragm. An upright film shows a thin white line with no markings beyond. A skin fold or the edge of a large bulla can copy that line; a bulla curves inward. CT if a bulla is possible: a tube in a bulla makes a leak that will not close.', ['ustrauma', 'signs']),
    F('Size: three rulers', '- UK 2010: large if the rim at the hilum is over 2 cm, about half the lung volume.\n- US 2001: large if the apex is more than 3 cm below the top of the chest.\n- Trauma: 35 mm or less at the widest place on CT.\nThe chest is a volume, so a 2 cm rim in a 10 cm half-chest is 1 - (8/10)^3 = 49% gone. Since 2023 the UK pathway puts symptoms before size. Air leaves by itself at 1.25 to 2.2% of the half-chest a day.', ['acisize', 'aci', 'btspath', 'ct35'], { varies: true }),
    F('First collapse, healthy lung', 'In 316 patients of 14 to 50 years with a moderate to large collapse, watching led to a full lung at 8 weeks in 94.4%, a tube or needle in 98.5%. Of those watched, 85% never needed a procedure, and fewer came back within a year (8.8% against 16.8%). The result weakens if patients lost to follow-up count as failures.\n- UK 2023: few symptoms, watch at any size.\n- Europe 2024: watching is reasonable; if you must act, needle before tube.\n- US 2001: watch only small ones. Newer practice has moved on.', ['brown', 'breathe', 'btspath', 'ers', 'accp'], { varies: true, updated: 'Updated 2024' }),
    F('Aspirate, or a walking device', 'Needle aspiration: 14 to 16 gauge cannula under local anesthetic, stop at resistance, much cough, or 2.5 L. About 4 in 10 need something more. More than 2.5 L means an open leak: place a small tube. A one-way valve device lets patients go home (median hospital days 0 against 4) but brought more adverse events (55% against 39%). It is not for diseased lungs.', ['aci', 'breathe', 'rampp']),
    F('Diseased lung', 'COPD, cystic fibrosis, interstitial disease, or 50 and over with heavy smoking: a small collapse can cause failure. Admit all. Small tube for most; oxygen to 88 to 92% in COPD. No bilevel mask until the air is drained. Think of Pneumocystis in a patient with HIV, and of a collapse near the menses in a woman with repeated right-sided episodes.', ['btspath', 'aci', 'btsniv', 'accp']),
    F('Tubes: which size', '- Adult, air: 14 Fr or smaller. Against 28 Fr in 40 injured patients: same success, pain 3 against 8 out of 10.\n- Adult, blood: 14 Fr did as well as 28 to 32 Fr in stable patients (failure 11% against 13%).\n- Children, one hospital\'s guide: newborn 8 to 12, infant 12 to 16, child 16 to 24, adolescent 20 to 32 Fr; smaller for air.\nPlace: triangle of safety between the pectoral and back muscles, above the 5th space, over the top edge of a rib. Give local anesthetic to the pleura. Never clamp a bubbling tube.', ['pigtail', 'pcat', 'rch', 'triangle', 'pleuraproc'], { varies: true }),
    F('Injury', 'Stable and 35 mm or less on CT: watching succeeded in 89%. Repeat the film in hours. Going to a ventilator or a flight: decide with the surgeon before leaving. Blood: 1,500 mL at once or 200 mL an hour for 2 to 4 hours is a call for the operating room. More: [[torso-trauma]].', ['ct35', 'tension']),
    F('Fluid: Light criteria', 'Exudate if any one is true:\n- fluid protein / serum protein over 0.5\n- fluid LDH / serum LDH over 0.6\n- fluid LDH over two thirds of the upper serum limit\nThey catch 98% of exudates but mislabel about a quarter of transudates, mostly after diuretics: then serum albumin minus fluid albumin over 1.2 g/dL points back to the heart. Clear heart failure on both sides needs no tap at first. A film needs about 175 mL to show fluid when upright.', ['bts2023', 'lightmis', 'effusion']),
    F('Fluid that needs a drain', 'With infection: pus, pH 7.20 or lower, or glucose under 60 mg/dL if no pH. Tube 14 Fr or less, antibiotic, then drug lysis or surgery if it does not clear. Children: see [[pneumonia]]. For relief of a large effusion take off at most 1.5 L in one go. Stop for cough, chest tightness or pain: lung that opens too fast can flood.', ['bts2023', 'pleuraproc']),
    F('Going home, flying, diving', 'After watching or aspiration: comfortable, walks without a drop in saturation, a repeat film that is no larger, a phone and someone at home. Clinic within 2 to 4 days at first. Return at once for more breathlessness. No flight until 7 days after a film shows a full lung. No scuba diving after a spontaneous collapse, unless both sides are operated and CT and lung function are normal. About 3 in 10 come back; stopping smoking lowers that. Second episode: surgeon.', ['btspath', 'breathe'], { varies: true }),
  ],
  traps: [
    'Waiting for the film while the pressure falls.',
    'A 5 cm needle at the front of a large man, no hiss, and "so it was not tension".',
    'Leaving a needle in place as if it were a tube.',
    'Tube for a calm 20-year-old because the film looks bad.',
    'Sending home a COPD patient with a "small" collapse.',
    'Bilevel mask before looking for air in the pleura.',
  ],
};
const ptxQ: Question[] = [
  Q('pneumothorax', 1, 'A ventilated 40-year-old drops from 118/70 to 62/40 within 3 minutes. Airway pressure is high, no breath sound on the left. A needle at the left front gives no hiss and no change. What now?', ['Finger thoracostomy at the left side', 'Portable film to confirm before a second try', 'Liter of saline and wait', 'Needle on the right side'], 0, 'On a ventilator tension kills in minutes, and a failed needle does not exclude it: the wall at the front is thicker than 5 cm in about 4 of 10 adults. A finger at the 4th or 5th space opens the chest for sure. A film costs time, fluid does not remove air, and the right side has breath sounds.', ['roberts', 'inaba', 'tension']),
  Q('pneumothorax', 2, 'A 22-year-old man has had mild chest pain since yesterday. Film: first collapse, 3 cm rim at the hilum. SpO2 98%, rate 16, walks without trouble. He asks for the least treatment that is safe. Best plan?', ['28 Fr chest tube and admission for suction', 'Watch, repeat film, clinic in 2 to 4 days', 'Surgery this week', 'Bilevel mask overnight, then a new film'], 1, 'In patients like him 94% had a full lung at 8 weeks with watching, and 85% never needed a procedure. UK and European guidance accept it when symptoms are few, whatever the size. A large tube brings pain without gain, surgery is for repeats, and positive pressure can enlarge the leak.', ['brown', 'btspath', 'ers']),
  Q('pneumothorax', 3, 'A 70-year-old with COPD is short of breath. Film: right collapse, rim 1.5 cm. SpO2 86% on air. Best plan?', ['Home and a film in a week', 'Aspirate, repeat the film, then home', 'Observe 4 hours, repeat the film, then home', 'Admit, small tube, oxygen to 88 to 92%'], 3, 'A diseased lung has no reserve, and he is hypoxic: both are high-risk features. A small tube and a bed are the rule. Aspiration often fails in COPD. Sending him home after any interval risks collapse at home.', ['btspath', 'aci']),
  Q('pneumothorax', 4, 'You place a tube for a stable traumatic pneumothorax without blood. What does a 14 Fr pigtail offer over a 28 Fr tube?', ['Fewer air leaks after removal', 'Less pain, equal success', 'Shorter insertion time', 'Fewer infections of the pleura'], 1, 'In the trial of 40 patients tube-site pain was 3.2 against 7.7 out of 10 right after placement, and success was similar. Insertion time and complications did not differ, so the other choices promise more than was shown.', ['pigtail']),
  Q('pneumothorax', 5, 'Pleural fluid beside a pneumonia: pH 7.14, glucose 48 mg/dL, cloudy. What is needed?', ['Antibiotic alone and film in a week', 'Diuretic and repeat tap', 'Small-bore drain now', 'Talc through the needle'], 2, 'pH 7.20 or lower means infected pleura that will not clear with drugs alone, and glucose under 60 agrees. A 14 Fr tube or smaller is enough to begin. Diuretics treat transudates, and talc is for repeated cancer fluid.', ['bts2023']),
  Q('pneumothorax', 6, 'An 8-month-old in a crash is gray and limp; the right chest does not move and has no sounds. Which needle and place fits best?', ['14 gauge, 8 cm, 2nd space', '14 gauge, 5 cm, 5th space', '22 gauge, 2.5 cm, 4th space, front of the armpit', '18 gauge, 4.5 cm, 2nd space'], 2, 'The CT study in children advises 22 gauge, 2.5 cm for infants at the 4th space, anterior axillary line. Adult lengths can pass through the lung into the heart or great vessels. 18 gauge, 4.5 cm belongs to a 10-year-old.', ['childneedle']),
  Q('pneumothorax', 7, 'A 19-year-old diver and frequent flyer had a spontaneous collapse, now healed on film yesterday. What do you tell him?', ['Fly tomorrow, dive in a month', 'No flight for a year, dive after CT', 'Fly in 7 days, no scuba', 'No limits after a clear film'], 2, 'The usual advice is 7 days from the clear film before a flight. Scuba is out for good, unless both sides have been operated and CT and lung function are normal, because trapped air expands on the way up. A year without flying has no basis.', ['breathe']),
];
const ptxC = C('pneumothorax', [
  ['Primary against secondary spontaneous pneumothorax', 'Primary: no known lung disease. Secondary: with lung disease, most often COPD.'],
  ['Tension pneumothorax: what comes last if the patient breathes alone', 'Low blood pressure. Distress, fast pulse and low saturation come first.'],
  ['Adult needle: site and length', '4th or 5th space in front of the midaxillary line, or 2nd space midclavicular. 5 cm slim, 8 cm large.'],
  ['Infant needle', '22 gauge, 2.5 cm, 4th space at the anterior axillary line.'],
  ['Rim over 2 cm at the hilum', 'About half the lung volume. "Large" in the 2010 UK rule.'],
  ['Watching a first collapse: 8-week result', '94.4% full lung; 15.4% needed a procedure.'],
  ['Triangle of safety', 'Pectoral edge, back muscle edge, about the 5th space, armpit at the tip.'],
  ['Light criteria', 'Protein ratio over 0.5, LDH ratio over 0.6, or fluid LDH over 2/3 of the upper serum limit. Any one: exudate.'],
  ['Pleural fluid that needs a drain in infection', 'Pus, pH 7.20 or lower, or glucose under 60 mg/dL.'],
  ['Flying after pneumothorax', '7 days after a film shows a full lung.'],
]);
const ptxCases: CaseFile[] = [
  { id: 'case-pneumothorax-1', topic: 'pneumothorax', title: 'A pop during class', setting: 'Malik, 16, tall and thin, dark brown skin. Sharp left chest pain an hour ago, sitting at his desk.', src: ['sb-brown', 'sb-btspath', 'sb-ers', 'sb-breathe', 'sb-aci'], takeaway: 'Treat the patient, not the rim. Watching is a plan with dates, not neglect.',
    steps: [
      { prompt: 'He talks in full sentences.', data: data([['HR', '88'], ['BP', '118/72'], ['RR', '18'], ['SpO2', '97% on air'], ['Left chest', 'quieter, drum-like at the top']]), choices: [
        { text: 'Needle in the left chest now', feedback: 'He is stable. Needles are for shock or falling pressure.' },
        { text: 'Upright film or lung ultrasound', correct: true, feedback: 'Right. Stable means there is time to look. Ask about asthma, family, long limbs and loose joints, and smoking or vaping.' },
        { text: 'ECG normal, so home', feedback: 'An ECG is wise, but it does not explain the quiet side.' },
      ] },
      { prompt: 'Film: left collapse, rim 2.6 cm at the hilum, no shift, no fluid. He has pain 3 of 10 after ibuprofen and walks the hall at 97%.', choices: [
        { text: '28 Fr tube and a bed for three days, since it is over 2 cm', feedback: 'That is the older size rule, with a tube twice as wide as needed.' },
        { text: 'Discuss watching against aspiration with him and his parents', correct: true, feedback: 'Right. The large trial took patients from 14 years. Few symptoms: watching is safe, and he can choose.' },
        { text: 'Surgery consult for tonight', feedback: 'Surgery is for a second episode, a leak that stays open, or special risk.' },
      ] },
      { prompt: 'They choose to watch. How long until the lung is up again, roughly?', choices: [
        { text: 'Three to four days at most', feedback: 'The pleura takes up only 1.25 to 2.2% of the half-chest a day.' },
        { text: 'Four to seven weeks', correct: true, feedback: 'Right. A 2.6 cm rim is about 60% of the volume; at 1.25 to 2.2% a day that is 27 to 48 days.' },
        { text: 'Six months', feedback: 'By 8 weeks 94% were fully up in the trial.' },
      ] },
      { prompt: 'Hours later the film is unchanged and he feels well. What makes the discharge safe?', choices: [
        { text: 'Film again in 3 months, and a call only if the pain is worse than today', feedback: 'Too late. Early growth is the risk.' },
        { text: 'Written signs to return, a visit in 2 to 4 days, no flight, no smoking', correct: true, feedback: 'Right. Also an adult at home and a ride. No flight until 7 days after a clear film, and no scuba.' },
        { text: 'Bed rest at home for a month', feedback: 'Not needed. Normal walking is fine; contact sport waits.' },
      ] },
    ] },
  { id: 'case-pneumothorax-2', topic: 'pneumothorax', title: 'Pressure gone after the ladder', setting: 'Mrs. Lindqvist, 58, 104 kg, light skin, fell 3 m onto her right side. The crew assisted her breathing with a bag on the way.', src: ['sb-roberts', 'sb-inaba', 'sb-needlemeta', 'sb-tension', 'sb-pcat'], takeaway: 'Positive pressure turns a small leak into arrest. If the needle is silent, use the finger.',
    steps: [
      { prompt: 'On arrival.', data: data([['BP', '74/46', 'low'], ['HR', '138', 'high'], ['SpO2', '80%', 'low'], ['Right chest', 'no sound, drum-like, broken ribs'], ['Neck veins', 'flat']]), choices: [
        { text: 'Flat veins exclude tension: look for blood first', feedback: 'She may have bled too, and then the veins stay flat. The silent side explains the picture.' },
        { text: 'Open the right chest now', correct: true, feedback: 'Right. Shock, silent side, and pushed breaths. No film.' },
        { text: 'Portable film, 5 minutes', feedback: 'On assisted breaths, 5 minutes can be the whole time she has.' },
      ] },
      { prompt: 'A colleague puts a 5 cm needle in the 2nd space at the front. No hiss. BP 60/36.', choices: [
        { text: 'So it was not air: give 2 units of blood and look for a pelvic bleed', feedback: 'At 104 kg the wall in front is often thicker than 5 cm. A silent needle proves nothing.' },
        { text: 'Finger thoracostomy at the 4th to 5th space, right side', correct: true, feedback: 'Right. A sure opening at the thinner site. An 8 cm needle at the side is the second choice.' },
        { text: 'Same needle again, 1 cm lower', feedback: 'Same wall, same length, same result.' },
      ] },
      { prompt: 'Air rushes out, BP 102/64, and 300 mL of dark blood follows.', choices: [
        { text: 'Dressing over the hole, then CT', feedback: 'On positive pressure the air comes back within minutes if the hole is covered.' },
        { text: 'Tube through the opening: 14 Fr to 28 Fr by what you do best', correct: true, feedback: 'Right. In stable patients a 14 Fr catheter failed as rarely as a 28 to 32 Fr tube. In an unstable one use what you place fastest.' },
        { text: 'Leave it open to air under the sheet and take her to the CT now', feedback: 'It works for a while on a ventilator, but she needs drainage of blood too.' },
      ] },
      { prompt: 'What amount of blood calls the surgeon to the operating room?', choices: [
        { text: '1,500 mL at once, or 200 mL an hour for 2 to 4 hours', correct: true, feedback: 'Right. And any amount if she stays in shock.' },
        { text: '500 mL in total', feedback: 'About what a film needs to show a hemothorax. A tube handles it.' },
        { text: 'Any amount, but only once the hemoglobin falls under 7', feedback: 'Whole blood is lost, so hemoglobin falls late.' },
      ] },
    ] },
];

/** Moves the right answer to a different place in each step, so position gives nothing away. */
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const n = s.choices.length, from = s.choices.findIndex((x) => x.correct), to = (k * 2 + i * 2 + 1) % n; const a = [...s.choices]; const [r] = a.splice(from, 1); a.splice(to, 0, r); return { ...s, choices: a }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [dyspneaT, asthmaT, pneumoniaT, ptxT],
  questions: [...dyspneaQ, ...asthmaQ, ...pneumoniaQ, ...ptxQ],
  flashcards: [...dyspneaC, ...asthmaC, ...pneumoniaC, ...ptxC],
  cases: [...dyspneaCases, ...asthmaCases, ...pneumoniaCases, ...ptxCases].map(spread),
  notConfirmed: [
    'The breathing simulators (asthma attack, tension pneumothorax) are teaching models. The direction of each change follows the sources; the exact numbers and minutes are drawn, not measured.',
    'GINA 2026 was read in its summary guide. That text gives no magnesium dose, no dexamethasone dose and no flowchart for children of 5 or younger; those numbers come from Canadian, US and Australian documents.',
    'The GOLD 2026 pocket guide prints no prednisone dose and no oxygen target. 40 mg for 5 days comes from the REDUCE trial, 88 to 92% from the 2010 oxygen trial and UK guidance.',
    'CURB-65 deaths by score are from the derivation cohort as reprinted in other papers; the printed abstract shows a different value for score 2. PSI classes IV and V come from a secondary table.',
    'The ACCP 2001 statement was read as an abstract; its 3 cm cutoff comes from an Australian state guide, and the advice to use a small catheter from a Canadian emergency summary.',
    'The Brown, RAMPP, 3Mg, CAPE COD, SAFER and SCOUT-CAP trials were read as abstracts.',
    'Tube sizes for children are one hospital’s guide, and hospitals differ by several French sizes.',
    'ATLS manuals are closed. Needle site and length come from a 2025 meta-analysis that quotes them.',
    'The normal thymus and round pneumonia on film, the bulla that copies a collapse, and the link of collapse with the menses are standard teaching, stated without a primary study.',
  ],
};
