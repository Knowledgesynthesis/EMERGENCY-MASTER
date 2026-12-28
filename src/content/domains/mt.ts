import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Metabolic emergencies: hyperglycemic crises, low glucose and hormone crises, potassium, sodium and the acid gap.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `mt-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `mt-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `mt-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('ada24', 'Umpierrez GE and others. Hyperglycaemic crises in adults with diabetes: a consensus report (ADA, EASD, AACE, JBDS, DTS). Diabetologia 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11343900'),
  S('ccjm', 'Review of the 2024 hyperglycaemic crises consensus report, with the diagnostic tables. Cleve Clin J Med 2025', 2025, 'https://www.ccjm.org/content/92/3/152.full.pdf', 'journal review that reproduces the criteria tables'),
  S('ispad', 'Glaser N and others. ISPAD clinical practice consensus guidelines 2022: diabetic ketoacidosis and hyperglycaemic hyperosmolar state. Pediatr Diabetes 2022', 2022, 'https://renaissance.stonybrookmedicine.edu/system/files/Ch.11._ISPAD_Guidelines_DKA_HHS_Pediatric_Diabetes_2022-_.pdf'),
  S('cps', 'Canadian Paediatric Society. Current recommendations for management of paediatric diabetic ketoacidosis', 2022, 'https://cps.ca/en/documents/position/current-recommendations-for-management-of-paediatric-diabetic-ketoacidosis'),
  S('fluid', 'Kuppermann N and others. Clinical trial of fluid infusion rates for pediatric diabetic ketoacidosis (PECARN FLUID). N Engl J Med 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6051773'),
  S('preg', 'Diabetic ketoacidosis in pregnancy: review of incidence, euglycaemic presentations and fetal loss', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9681617'),
  S('steglatro', 'Ertugliflozin (Steglatro) prescribing information, revised 06/2026. FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/209803s012lbl.pdf'),
  S('saem', 'SAEM CDEM paediatric emergency medicine curriculum: hypoglycaemia', 2024, 'https://www.saem.org/about-saem/academies-interest-groups-affiliates2/cdem/for-students/online-education/peds-em-curriculum/endocrine/hypoglycemia', 'the page\u2019s own table doubles the dose its text gives; the gram-based dose is used here'),
  S('rchhypo', "Royal Children's Hospital Melbourne. Hypoglycaemia clinical practice guideline", 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/Hypoglycaemia_Guideline/'),
  S('hopkins', 'Johns Hopkins All Children\u2019s. Persistent hypoglycaemia clinical pathway', 2024, 'https://hopkinsmedicine.org/-/media/files/allchildrens/clinical-pathways/persistent-hypoglycemia-clinical-pathway-2_13_2024.pdf', 'hospital pathway'),
  S('octreo', 'Quebec antidote monograph: octreotide for sulfonylurea and meglitinide hypoglycaemia', 2024, 'https://www.ciusss-capitalenationale.gouv.qc.ca/en/antidotes/octreotide'),
  S('baqsimi', 'Baqsimi (glucagon) nasal powder label, revised 6/2026. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=32ba41fa-4158-40af-8cb2-03693c248994'),
  S('kitgone', 'diaTribe. As glucagon options expand, Lilly discontinues the Emergency Kit', 2022, 'https://diatribe.org/glucagon-options-expand-lilly-discontinues-emergency-kit', 'news report of the manufacturer\u2019s notice'),
  S('endo16', 'Bornstein SR and others. Diagnosis and treatment of primary adrenal insufficiency: Endocrine Society guideline, management table', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4880116/table/T3'),
  S('rchadrenal', "Royal Children's Hospital Melbourne. Adrenal crisis and acute adrenal insufficiency", 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/adrenal_crisis_and_acute_adrenal_insufficiency/'),
  S('ese24', 'Beuschlein F and others. Glucocorticoid-induced adrenal insufficiency: joint ESE and Endocrine Society guideline. Eur J Endocrinol 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11180513'),
  S('bwps', 'Burch-Wartofsky point scale, reproduced with its point values and bands', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6721612/table/T4'),
  S('storm', 'Treatment of thyrotoxic storm: drug, dose and comment table (Thyroid 2016 guideline era)', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5014602/table/T4'),
  S('msdstorm', 'Merck Manual Professional. Treatment of thyroid storm', 2025, 'https://www.msdmanuals.com/professional/multimedia/table/treatment-of-thyroid-storm'),
  S('pregstorm', 'Management of thyroid storm in pregnancy: review table', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10792856/table/Tab3'),
  S('myx', 'Endotext. Myxedema coma and severe hypothyroidism', 2024, 'https://www.endotext.org/wp-content/uploads/pdfs/myxedema-and-coma-severe-hypothyroidism.pdf'),
  S('ukka', 'UK Kidney Association. Clinical practice guideline: management of hyperkalaemia in adults, updated July 2026', 2026, 'https://www.ukkidney.org/sites/default/files/documents/FINAL%20VERSION%20-%20UKKA%20CLINICAL%20PRACTICE%20GUIDELINE%20-%20MANAGEMENT%20OF%20HYPERKALAEMIA%20IN%20ADULTS%20-%20UPDATED%20JULY%202026_0.pdf'),
  S('aha25', 'American Heart Association 2025 guidelines, part 10: adult and paediatric special circumstances of resuscitation', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation'),
  S('afp15k', 'Viera AJ, Wouk N. Potassium disorders: hypokalemia and hyperkalemia. Am Fam Physician 2015 (drug table)', 2015, 'https://www.aafp.org/afp/2015/0915/p487'),
  S('afp23k', 'Kardalas E and others. Potassium disorders. Am Fam Physician 2023', 2023, 'https://aafp.org/pubs/afp/issues/2023/0100/potassium-disorders-hypokalemia-hyperkalemia.pdf'),
  S('insdose', 'Moussavi K and others. Comparison of IV insulin dosing strategies for hyperkalemia in the emergency department. Crit Care Explor 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7188424'),
  S('dig', 'Levine M, Nikkanen H, Pallin DJ. The effects of intravenous calcium in patients with digoxin toxicity. J Emerg Med 2011', 2011, 'https://www.medschool.umaryland.edu/em/cme/umem-educational-pearls/?id=1331', 'summary of the paper, read through a teaching pearl'),
  S('rchhyperk', "Royal Children's Hospital Melbourne. Hyperkalaemia", 2024, 'https://rch.org.au/clinicalguide/guideline_index/hyperkalaemia'),
  S('rchhypok', "Royal Children's Hospital Melbourne. Hypokalaemia", 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/hypokalaemia/'),
  S('afpna', 'Miller NE, Rushlow D, Stacey SK. Diagnosis and management of sodium disorders. Am Fam Physician 2023', 2023, 'https://www.aafp.org/pubs/afp/issues/2023/1100/sodium-disorders-hyponatremia-hypernatremia.html'),
  S('sumi', 'Sumi H and others. Treatment of hyponatraemia: guidelines, trials and expert practice. Clin Exp Nephrol 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11893709'),
  S('ayus', 'Ayus JC and others. Rate of sodium correction and outcomes in severe hyponatraemia: systematic review and meta-analysis. JAMA Intern Med 2025', 2025, 'https://pubmed.ncbi.nlm.nih.gov/39556338/', 'abstract only'),
  S('qldna', "Queensland Children's Hospital. Treatment of severe hyponatraemia in children", 2023, 'https://www.childrens.health.qld.gov.au/wp-content/uploads/PDF/guidelines/gdl-04112.pdf'),
  S('rchhypernat', "Royal Children's Hospital Melbourne. Hypernatraemia", 2020, 'https://www.rch.org.au/clinicalguide/guideline_index/hypernatraemia/'),
  S('hyperna', 'Yun G, Baek SH, Kim S. Evaluation and management of hypernatraemia in adults. Korean J Intern Med 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10175862'),
  S('gapaj', 'The anion gap in the era of ion-selective electrodes: reference range 3 to 9. Cleve Clin J Med 2023', 2023, 'https://www.ccjm.org/content/90/10/619'),
  S('delta', 'Updated review of the serum anion gap and the delta ratio. MDCalc review 2025', 2025, 'https://mdcalc.scholasticahq.com/article/154676-updated-review-of-serum-anion-gap', 'review article'),
  S('osm', 'Calculated osmolality and the osmolal gap: formula and accepted limits', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6683589/table/T1'),
  S('winter', 'Expected compensation in acid-base disorders, including Winter\u2019s formula. Kidney360 2022', 2022, 'https://doi.org/10.34067/KID.0008102021'),
  S('msdacid', 'Merck Manual Professional. Metabolic acidosis', 2025, 'https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/metabolic-acidosis'),
];

/* ═════════════════ 1. DKA and HHS ═════════════════ */

const dkaTopic: Topic = {
  id: 'dka-hhs', name: 'DKA and HHS', short: 'DKA, HHS', pillar: 'metabolic', hue: 30, icon: 'FlaskConical',
  oneLiner: 'Insulin closes the ketones, fluid fixes the osmolality, and potassium decides when the insulin may start.',
  bigIdeas: [
    'The 2024 rules diagnose DKA on ketones and pH, not on the sugar: a known diabetic with a glucose of 180 can be in full ketoacidosis.',
    'Potassium comes before insulin. Under 3.5 the insulin waits, however bad the gas looks.',
    'The insulin drip is there to close the ketones. When the glucose falls, you add dextrose and keep the insulin running; you do not turn it off.',
    'Fluid is the treatment for the osmolality, and in children it is also the main risk: a sodium that will not rise as the sugar falls is the warning.',
    'HHS is a 9 litre deficit and a slow correction. Dropping the glucose or the osmolality fast is the harm.',
    'Both pictures sit in the same patient in more than a third of crises.',
  ],
  tools: ['dka-or-hhs', 'dka-run', 'child-dka-fluids'],
  facts: [
    F('The words', '- **DKA**: the three Ds of the 2024 report. **D**iabetes (glucose 200 mg/dL or more, or any known diabetes), **K**etones (beta-hydroxybutyrate 3.0 mmol/L or more, or urine ketones 2+ or more), **A**cidosis (pH under 7.3, bicarbonate under 18 mmol/L, or both).\n- **Beta-hydroxybutyrate (BOHB)**: the ketone that matters. The urine dipstick measures acetoacetate instead, so it lags and can look worse as the patient improves.\n- **HHS**: hyperosmolar hyperglycaemic state. Glucose 600 mg/dL or more, raised osmolality, almost no ketones, no acidosis.\n- **Effective osmolality**: 2 x sodium + glucose/18. Urea crosses cell membranes freely, so it adds nothing to the pull on brain cells and is left out.\n- **Euglycemic DKA**: the same ketoacidosis with a glucose under 200 mg/dL.\n- The anion gap was dropped from the DKA criteria in 2024.', ['ada24', 'ccjm'], { updated: 'Updated 2025' }),
    F('How the two differ in the body', 'In DKA there is almost no insulin, so fat is broken down and the liver turns the fatty acids into ketoacids: the acid comes first and the patient breathes it off (deep, quiet Kussmaul breathing). In HHS a little insulin is left, enough to stop ketogenesis but not enough to clear glucose, so the sugar climbs for days, drags water out through the kidney and the osmolality does the damage. That is why DKA arrives in hours in a young person and HHS over a week in an older one.', ['ada24']),
    F('Severity, and where the patient goes', '| | Mild | Moderate | Severe |\n| --- | --- | --- | --- |\nKetones 3.0 to 6.0 in mild and moderate, over 6.0 in severe.\n- **Mild**: pH over 7.25 to under 7.30, or bicarbonate 15 to 18; alert; an observation unit.\n- **Moderate**: pH 7.0 to 7.25, or bicarbonate 10 to under 15; alert or drowsy; a step-down bed.\n- **Severe**: pH under 7.0, or bicarbonate under 10, or ketones over 6.0; stupor or coma; intensive care.', ['ada24']),
    F('What the 2024 report changed', '- Glucose for DKA fell from over 250 to 200 mg/dL or more, and known diabetes now satisfies that criterion on its own.\n- Ketones became a number: BOHB 3.0 mmol/L or more.\n- HHS osmolality fell from over 320 to **effective osmolality over 300**, or total osmolality over 320.\n- HHS bicarbonate moved from over 18 to 15 or more, and stupor or coma stopped being a criterion.\n- A site still using the 2009 thresholds will miss euglycemic DKA and will call a genuine HHS something else.', ['ccjm', 'ada24'], { updated: 'Updated 2025' }),
    F('Fluid in an adult', '- Isotonic saline or a balanced crystalloid, 500 to 1000 mL/h for the first 2 to 4 hours. 250 mL boluses for an older patient or one with heart or kidney failure.\n- Balanced crystalloid is linked to faster resolution of DKA and less hyperchloraemic acidosis than saline.\n- Replace the deficit over 24 to 48 hours, about half of it in the first 8 to 12 hours.\n- 0.45% saline only in HHS, and only when the osmolality is not falling despite adequate fluid and insulin.\n- Dextrose 5 to 10% once the glucose is under 250 mg/dL, in both DKA and HHS.', ['ada24', 'ccjm'], { varies: true }),
    F('The potassium gate', 'Total body potassium is depleted in every crisis, however normal the serum looks: acid and insulin lack have pushed it out of the cells.\n- **Under 3.5 mmol/L**: give 10 to 20 mmol/h and **hold the insulin** until it is above 3.5.\n- **3.5 to 5.0**: add 10 to 20 mmol to each litre of fluid, aiming for 4 to 5.\n- **Above 5.0**: no potassium; recheck in 2 hours.\n- Check at baseline, 2 hours after insulin starts, then every 4 hours. A treatment potassium of 2.5 or less carries about five times the odds of death.', ['ada24']),
    F('Insulin: route, rate and what it is for', '- Fixed rate 0.1 U/kg/h by vein. No bolus, except 0.1 U/kg once if the infusion is delayed.\n- Glucose under 250: add dextrose and reduce to 0.05 U/kg/h. Do not stop the insulin, because the ketones are not closed.\n- **Mild or moderate DKA** may be treated with subcutaneous rapid-acting insulin, 0.1 units/kg every hour or 0.2 units/kg every 2 hours, with close nursing. Not for severe DKA and not for HHS.\n- **HHS**: 0.05 U/kg/h, or 0.1 U/kg/h if ketones are 3.0 or more, pH is under 7.30 or bicarbonate is under 18.\n- Basal insulin 0.15 to 0.3 U/kg alongside the drip shortens the stay.', ['ada24', 'ccjm']),
    F('Bicarbonate and phosphate', 'Neither is routine. Bicarbonate only below a pH of 7.0: 100 mmol of 8.4% in 400 mL of water every 2 hours until the pH passes 7.0. Below a pH of 6.9 in a child it is reserved for life-threatening hyperkalaemia or failing cardiac contractility. Phosphate only below 1.0 mmol/L with weakness of the breathing or the heart; give it as potassium phosphate, 20 to 30 mmol, and count it in the potassium.', ['ada24', 'ispad', 'msdacid'], { varies: true }),
    F('When it is over', '- **DKA resolved**: ketones under 0.6 mmol/L with venous pH 7.3 or more, or bicarbonate 18 or more. Do not use the anion gap, and never use urine ketones, which stay positive for hours.\n- **HHS resolved**: osmolality under 300 mOsm/kg, glucose under 250 mg/dL, urine output over 0.5 mL/kg/h, and the person is themselves again.\n- Overlap subcutaneous insulin 1 to 2 hours **before** the drip is stopped. Insulin naive: 0.5 to 0.6 U/kg/day, or about 0.3 U/kg/day when hypoglycaemia is a worry.', ['ada24']),
    F('HHS has speed limits', 'Glucose may not fall faster than 90 to 120 mg/dL an hour. Sodium may not fall more than 10 mmol/L in 24 hours. Effective osmolality should come down 3 to 8 mOsm/kg an hour. As the glucose falls the measured sodium must **rise**; a sodium that stays flat or falls means free water is going in too fast.', ['ada24']),
    F('Children are a different disease', '- Assume 5% dehydration in mild, 7% in moderate, 10% in severe. Bolus 10 to 20 mL/kg of 0.9% saline over 20 to 30 minutes, 20 mL/kg if perfusion is poor.\n- Insulin starts an hour after the fluid, at 0.05 to 0.1 U/kg/h, and never as a bolus.\n- Potassium 40 mmol/L in the infusate once urine has been passed, up to 0.5 mmol/kg/h.\n- Add dextrose at a glucose of 250 to 300 mg/dL, or sooner if the fall is steeper than 90 mg/dL an hour.\n- PECARN FLUID settled the old argument: among 1389 episodes, neither the speed of the fluid nor its sodium content changed the neurological outcome (brain injury 0.9%, mental status decline 3.5%; fast versus slow relative risk 0.76, 95% CI 0.44 to 1.33). Fluid speed is not the lever people thought it was.', ['ispad', 'fluid', 'cps']),
    F('Brain injury in a child with DKA', 'Clinically overt injury happens in 0.5 to 0.9% of children, and 21 to 24% of those children die. Risks at presentation: urea nitrogen over 20 mg/dL, pH under 7.1, pCO2 under 21 mmHg, age under 5.\n- Warning signs **during** treatment: a headache or vomiting that begins after treatment started, a heart rate that slows without sleep or extra volume, a falling score, a cranial nerve palsy.\n- Bedside criteria (one diagnostic, two major, or one major and two minor) are 92% sensitive with 4% false positives.\n- Treat first: mannitol 0.5 to 1 g/kg over 10 to 15 minutes, or 3% saline 2.5 to 5 mL/kg over 10 to 15 minutes (Canada: 5 mL/kg, maximum 250 mL). Scan afterwards.', ['ispad', 'cps']),
    F('Triggers, and the ones people miss', '- Insulin omission causes 41 to 60% of US admissions; infection 14 to 16% in the US and up to 58% worldwide, and 30 to 60% of HHS. New diabetes accounts for 6 to 21% of adult DKA.\n- **SGLT2 inhibitors**: DKA in about 4% of type 1 users, with 5 to 17 times the risk. Stop the drug on admission. Glucosuria lasts 4 days after the last tablet and ketoacidosis has been reported beyond 6 days, so hold it at least 4 days before surgery or a long fast.\n- **Pregnancy**: DKA in up to 2% of pregestational diabetic pregnancies, and 21% of those are euglycemic. Steroids given for fetal lungs can set it off ([[late-pregnancy]]).\n- Inpatient mortality is 0.2% in type 1 and 1.0% in type 2, but 8% when DKA and HHS come together.', ['ada24', 'steglatro', 'preg'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Waiting for a glucose of 250 before calling it DKA. The 2024 criterion is 200, or simply known diabetes.',
    'Starting insulin with a potassium of 3.2 because the pH looks frightening.',
    'Stopping the insulin when the sugar falls instead of adding dextrose and halving the rate.',
    'Following urine ketones to decide the patient is better: they measure the wrong ketone and go up as the patient recovers.',
    'Correcting an HHS glucose by 300 mg/dL in the first hour.',
    'Treating a child with repeated boluses on the belief that fluid speed causes brain injury; PECARN found no difference, and under-resuscitating a shocked child is its own harm.',
  ],
};
const dkaQ: Question[] = [
  Q('dka-hhs', 1, 'A 38-year-old with type 2 diabetes on empagliflozin has vomited for three days since a dental abscess. Glucose 174 mg/dL, pH 7.11, bicarbonate 10 mmol/L, beta-hydroxybutyrate 5.4 mmol/L, anion gap 27. What is the diagnosis?', ['Euglycemic diabetic ketoacidosis', 'Starvation ketosis', 'Lactic acidosis from sepsis', 'Hyperosmolar hyperglycaemic state', 'No metabolic emergency: the glucose is normal'], 0, 'Ketones of 5.4 with a pH of 7.11 in a person with known diabetes meets all three 2024 criteria, because known diabetes satisfies the glucose criterion whatever the sugar. Starvation ketosis does not take the pH to 7.11 or the ketones above 3. Lactate is not measured here and the story names the SGLT2 inhibitor. HHS needs a glucose of 600 or more with almost no ketones.', ['ada24', 'ccjm']),
  Q('dka-hhs', 2, 'A 27-year-old in DKA weighs 80 kg. pH 7.04, bicarbonate 7, glucose 560 mg/dL, potassium 3.1 mmol/L. Saline is running at 1 L/h. What comes next?', ['Insulin at 8 units/h, with potassium 20 mmol/L added to the fluid', 'Potassium 10 to 20 mmol/h, insulin once it is above 3.5', 'An insulin bolus of 8 units, then 8 units/h', 'Sodium bicarbonate 100 mmol, then insulin', 'Insulin at half rate, 4 units/h, with no potassium'], 1, 'Below 3.5 the insulin waits: it drives the last of the extracellular potassium into the cells and the level can fall into the range that carries about five times the odds of death. Running insulin at any rate, bolus or half rate, does the same thing more slowly. Bicarbonate is considered only below a pH of 7.0 and changes nothing about the potassium gate.', ['ada24']),
  Q('dka-hhs', 3, 'Four hours into treatment of an adult with DKA the glucose is 212 mg/dL, pH 7.18, bicarbonate 13, ketones 3.8 mmol/L. The insulin is at 0.1 U/kg/h. What should happen?', ['Stop the insulin and recheck in 2 hours', 'Keep the insulin at the same rate and change nothing in the fluid', 'Add 5 to 10% dextrose and drop the insulin to 0.05 U/kg/h', 'Switch to subcutaneous insulin now', 'Give a second fluid bolus and stop the insulin'], 2, 'The acidosis has not resolved, so insulin has to keep running; dextrose is what lets it. Stopping the insulin reopens ketogenesis and the gap. Leaving the fluid sugar-free guarantees hypoglycaemia, which during treatment carries about four times the odds of death. The switch to subcutaneous insulin waits for ketones under 0.6 with pH 7.3 or bicarbonate 18.', ['ada24']),
  Q('dka-hhs', 4, 'An 8-year-old with DKA has had fluid and insulin for 5 hours. He now says his head hurts, vomits twice, and his pulse falls from 140 to 112 while awake. What is the first action?', ['CT head before any treatment', 'Stop the insulin and recheck the glucose', 'Double the fluid rate for cerebral perfusion', 'Mannitol 0.5 to 1 g/kg or 3% saline 2.5 to 5 mL/kg now', 'Give sodium bicarbonate to correct the acidosis and recheck the gas'], 3, 'A headache and vomiting that start during treatment with a heart rate that slows while awake meet the bedside criteria for DKA brain injury, which kill 21 to 24% of the children who get it; the osmotic agent goes in before the scanner. Imaging first wastes the minutes that matter. Stopping insulin or giving bicarbonate treats nothing here, and more fluid makes the swelling worse.', ['ispad', 'cps']),
  Q('dka-hhs', 5, 'A 78-year-old from a care home has glucose 1080 mg/dL, sodium 158 mmol/L, urea nitrogen 58 mg/dL, pH 7.33, bicarbonate 20, ketones 1.2 mmol/L, and is drowsy. Which single statement is correct?', ['Effective osmolality is over 300 and this is HHS', 'This is mild DKA by the 2009 criteria', 'Insulin should run at 0.1 U/kg/h from the start', 'The sodium of 158 proves salt excess, so give free water fast', 'Bicarbonate of 20 excludes a hyperglycaemic crisis'], 0, 'Effective osmolality is 2 x 158 + 1080/18 = 376, far above 300, with ketones under 3 and no acidosis: HHS. Insulin in HHS starts at 0.05 U/kg/h, because the fluid does most of the work. The high sodium is a water deficit, not salt excess, and correcting it faster than 10 mmol/L a day is the harm. A bicarbonate of 20 is part of the HHS definition, not a reason to exclude it.', ['ada24', 'ccjm']),
  Q('dka-hhs', 6, 'A 24 kg child with severe DKA (pH 7.05) is 10% dehydrated after a 240 mL bolus. Using a 48 hour deficit and Holliday-Segar maintenance, what is the hourly rate, and what goes in the fluid?', ['About 240 mL/h, and no potassium until a formal laboratory level returns', 'About 65 mL/h, potassium only if the level is under 3', 'About 111 mL/h, with potassium 40 mmol/L once urine is passed', 'About 111 mL/h, with sodium bicarbonate added', 'Twice maintenance with 5% dextrose from the start'], 2, 'The deficit is 2400 mL, less the 240 mL bolus, spread over 48 hours (45 mL/h), plus maintenance of 66 mL/h: about 111 mL/h. Potassium goes in at 40 mmol/L once urine has been passed, because total body potassium is low whatever the serum shows. 240 mL/h is roughly twice the calculated rate, bicarbonate is not used, and dextrose waits until the glucose reaches 250 to 300.', ['ispad', 'cps']),
  Q('dka-hhs', 7, 'Which result tells you an adult\u2019s DKA has resolved?', ['Urine ketones negative', 'Beta-hydroxybutyrate 0.4 mmol/L with pH 7.32', 'Glucose under 200 mg/dL', 'Anion gap of 14 with ketones of 2.0', 'The patient feels hungry and is asking to eat breakfast'], 1, 'Resolution is ketones under 0.6 mmol/L with pH 7.3 or more (or bicarbonate 18 or more). Urine ketones measure acetoacetate and rise while the patient improves, so they cannot be the endpoint. A glucose under 200 says nothing about the acid, the 2024 report tells you not to use the gap, and appetite is encouraging but not a criterion.', ['ada24']),
];
const dkaFc = C('dka-hhs', [
  ['DKA, 2024 criteria', 'Glucose 200 mg/dL or more (or any known diabetes); BOHB 3.0 mmol/L or more (or urine ketones 2+); pH under 7.3 or bicarbonate under 18.'],
  ['HHS, 2024 criteria', 'Glucose 600 or more; effective osmolality over 300 or total over 320; BOHB under 3.0; pH 7.3 or more with bicarbonate 15 or more.'],
  ['Effective osmolality', '2 x sodium + glucose/18. Urea is left out because it crosses cell membranes.'],
  ['Corrected sodium', 'Measured sodium + 1.6 for every 100 mg/dL of glucose above 100.'],
  ['The potassium gate', 'Under 3.5: hold insulin, give 10 to 20 mmol/h. 3.5 to 5.0: 10 to 20 mmol a litre. Over 5.0: none, recheck in 2 hours.'],
  ['Adult insulin rate', '0.1 U/kg/h fixed; 0.05 U/kg/h in HHS, or once dextrose is added below a glucose of 250.'],
  ['Subcutaneous option', 'Mild or moderate DKA: rapid-acting insulin 0.1 units/kg hourly or 0.2 units/kg 2-hourly. Never in severe DKA or HHS.'],
  ['Child insulin', '0.05 to 0.1 U/kg/h starting an hour after fluid, and never a bolus.'],
  ['DKA brain injury dose', 'Mannitol 0.5 to 1 g/kg, or 3% saline 2.5 to 5 mL/kg, over 10 to 15 minutes. Treat first, scan after.'],
  ['HHS speed limits', 'Glucose down no more than 90 to 120 mg/dL/h, sodium no more than 10 mmol/L/day, osmolality 3 to 8 mOsm/kg/h.'],
]);
const dkaCases: CaseFile[] = [
  {
    id: 'case-dka-hhs-1', topic: 'dka-hhs', title: 'The pump that failed', setting: 'A 27-year-old man, 80 kg, with type 1 diabetes. His pump alarmed yesterday evening and he went to bed. Since 04:00 he has vomited and cannot stop breathing deeply.',
    steps: [
      {
        prompt: 'First gas and chemistry are back. What do you call this, and what is the first order?',
        data: data([['Glucose', '560 mg/dL', 'high'], ['pH', '7.04', 'low'], ['Bicarbonate', '7 mmol/L', 'low'], ['Beta-hydroxybutyrate', '6.1 mmol/L', 'high'], ['Potassium', '3.1 mmol/L', 'low'], ['Sodium', '128 mmol/L', 'low']]),
        choices: [
          { text: 'Severe DKA: saline 1 L/h with potassium, insulin held', correct: true, feedback: 'Right. Ketones over 6 and a pH under 7.0 make this severe. Fluid and potassium go first; the insulin waits for a potassium above 3.5.' },
          { text: 'Severe DKA: 8 unit bolus then 8 units/h, potassium in the bag', feedback: 'The potassium is 3.1. Insulin now will push it lower, and a treatment potassium of 2.5 or less carries about five times the odds of death.' },
          { text: 'Mixed DKA and HHS: start 0.45% saline', feedback: 'Effective osmolality is 2 x 128 + 31 = 287, which is not hyperosmolar. Hypotonic fluid is for HHS whose osmolality will not fall, not for this.' },
          { text: 'Give 100 mmol of bicarbonate first', feedback: 'Bicarbonate is considered below a pH of 7.0, but it is never the first order and it drives potassium down further.' },
        ],
      },
      {
        prompt: 'An hour on, the potassium is 3.7 and the sodium reads 128 with a glucose of 505. The nurse asks whether the low sodium needs treating.',
        data: data([['Potassium', '3.7 mmol/L'], ['Sodium (measured)', '128 mmol/L', 'low'], ['Glucose', '505 mg/dL', 'high']]),
        choices: [
          { text: 'Start insulin; the corrected sodium is 134', correct: true, feedback: 'Correct. 1.6 per 100 mg/dL above 100 gives 128 + 6.5 = 134.5. The water glucose pulled in explains the reading, and the gate is now open.' },
          { text: 'Give 3% saline for a sodium of 128', feedback: 'This is dilution by glucose, not a true sodium deficit. Hypertonic saline here would push the osmolality up and buy a complication.' },
          { text: 'Switch to 0.45% saline to protect the brain', feedback: 'Hypotonic fluid lets the measured sodium fall as the glucose comes down, which is the direction you do not want.' },
          { text: 'Hold insulin until the sodium is above 135', feedback: 'There is no sodium gate in DKA. The gate is potassium, and it is open at 3.7.' },
        ],
      },
      {
        prompt: 'At hour 4: glucose 212 mg/dL, pH 7.18, bicarbonate 13, ketones 3.6, potassium 4.2.',
        data: data([['Glucose', '212 mg/dL'], ['pH', '7.18', 'low'], ['Ketones', '3.6 mmol/L', 'high'], ['Potassium', '4.2 mmol/L']]),
        choices: [
          { text: 'Add 10% dextrose and reduce insulin to 4 units/h', correct: true, feedback: 'Yes. Below 250 the dextrose goes up so the insulin can stay on and finish the ketones.' },
          { text: 'Stop the insulin, restart when glucose exceeds 250', feedback: 'That reopens ketogenesis; the gap will widen again and the stay will lengthen.' },
          { text: 'Keep insulin at 8 units/h with sugar-free fluid', feedback: 'The glucose will be under 70 within the hour, and hypoglycaemia during treatment carries about four times the odds of death.' },
          { text: 'Change to subcutaneous insulin and move to the ward', feedback: 'Ketones are 3.6 and the pH is 7.18: the acidosis has not resolved, so the drip stays.' },
        ],
      },
      {
        prompt: 'At hour 10 he is hungry and alert. Ketones 0.4, pH 7.34, bicarbonate 19, glucose 168. What ends the drip safely?',
        data: data([['Ketones', '0.4 mmol/L'], ['pH', '7.34'], ['Bicarbonate', '19 mmol/L'], ['Glucose', '168 mg/dL']]),
        choices: [
          { text: 'Give subcutaneous insulin, stop the drip an hour later', correct: true, feedback: 'Right. The overlap covers the 5 minute half-life of the infusion; stopping first is how people bounce back into DKA.' },
          { text: 'Stop the drip now and write up insulin with breakfast', feedback: 'An unoverlapped stop leaves him without insulin for hours and the ketones return.' },
          { text: 'Keep the drip until the anion gap is 8', feedback: 'The 2024 report says not to use the gap as the endpoint. Ketones and pH have already answered.' },
          { text: 'Keep the drip overnight because the bicarbonate is 19', feedback: 'Bicarbonate of 18 or more with ketones under 0.6 is resolution.' },
        ],
      },
    ],
    takeaway: 'Potassium before insulin, dextrose before the drip comes off, and overlap the subcutaneous dose by an hour or two.', src: ['mt-ada24', 'mt-ccjm'],
  },
  {
    id: 'case-dka-hhs-2', topic: 'dka-hhs', title: 'Eight years old, breathing hard', setting: 'An 8-year-old girl, 24 kg, three weeks of thirst and bedwetting, two days of abdominal pain. Alert but tired, deep sighing breaths, capillary refill 3 seconds, blood pressure 92/58.',
    steps: [
      {
        prompt: 'What does she get in the first 30 minutes?',
        data: data([['Glucose', '466 mg/dL', 'high'], ['pH', '7.05', 'low'], ['Bicarbonate', '7 mmol/L', 'low'], ['Potassium', '4.6 mmol/L'], ['Urea nitrogen', '22 mg/dL', 'high'], ['pCO2', '18 mmHg', 'low']]),
        choices: [
          { text: '0.9% saline 240 mL over 30 minutes, insulin later', correct: true, feedback: 'Right. Fluid first, insulin an hour later, and no bolus of insulin at any point in a child.' },
          { text: 'Insulin 0.1 U/kg/h immediately with the fluid', feedback: 'Insulin starts an hour after the fluid in children. Starting together is linked with the steepest early falls in osmolality.' },
          { text: '20 mL/kg boluses repeated until the refill is normal', feedback: 'Her perfusion is poor but she is not shocked. PECARN showed fluid speed did not change neurological outcome; repeated boluses here add osmolar swings for nothing.' },
          { text: 'Sodium bicarbonate for a pH of 7.05', feedback: 'Bicarbonate is not used in paediatric DKA except for life-threatening hyperkalaemia or failing contractility.' },
        ],
      },
      {
        prompt: 'The ward asks for her maintenance rate and what the bags should contain. Deficit assumed 10%.',
        data: data([['Weight', '24 kg'], ['Deficit', '10% = 2400 mL'], ['Bolus given', '240 mL'], ['Urine', 'passed in the department']]),
        choices: [
          { text: 'About 111 mL/h with potassium 40 mmol/L', correct: true, feedback: 'Correct: (2400 - 240)/48 = 45 mL/h plus 66 mL/h maintenance. Potassium 40 mmol/L now that she has passed urine.' },
          { text: 'About 111 mL/h of 0.45% saline with no potassium', feedback: 'The rate is right but her total body potassium is low; 40 mmol/L goes in once urine is documented.' },
          { text: '66 mL/h, maintenance only', feedback: 'That leaves 2160 mL of deficit unreplaced. She stays dry and the ketones take longer to clear.' },
          { text: '250 mL/h until the glucose is normal', feedback: 'Over twice the calculated rate, and the glucose is not what you are chasing.' },
        ],
      },
      {
        prompt: 'At hour 3 the glucose is 268 and falling 110 mg/dL an hour. The registrar wants to halve the insulin.',
        data: data([['Glucose', '268 mg/dL'], ['Fall', '110 mg/dL/h', 'high'], ['Ketones', '4.4 mmol/L', 'high'], ['pH', '7.14', 'low']]),
        choices: [
          { text: 'Start the second bag for 5% dextrose, keep the insulin', correct: true, feedback: 'Right. Both bags hold the same electrolytes and only one has the dextrose, so the ratio sets the strength without a new prescription. The insulin keeps closing the ketones.' },
          { text: 'Halve the insulin to 0.05 U/kg/h and keep sugar-free fluid', feedback: 'Allowed in a child with a pH above 7.15, but her pH is 7.14 and the ketones are 4.4. Dextrose is the better lever.' },
          { text: 'Stop the insulin for an hour', feedback: 'The ketones rebound and the pH falls again.' },
          { text: 'Give a 10 mL/kg bolus because the sugar is coming down fast', feedback: 'A falling glucose is not hypovolaemia, and extra free water is what you are trying to avoid.' },
        ],
      },
      {
        prompt: 'At hour 6 she has a headache, vomits, and the monitor shows the pulse falling from 138 to 114 while she is awake and talking.',
        data: data([['Heart rate', '114 (was 138)', 'low'], ['Glasgow Coma Scale', '14', 'low'], ['Blood pressure', '112/72', 'high'], ['Glucose', '198 mg/dL']]),
        choices: [
          { text: '3% saline 2.5 to 5 mL/kg (60 to 120 mL) or mannitol 0.5 to 1 g/kg now, head up, call intensive care', correct: true, feedback: 'Yes. A new headache, vomiting and a sustained fall of more than 20 beats meet the bedside criteria. The drug goes in before the scanner.' },
          { text: 'CT head first to confirm the swelling', feedback: 'The criteria are 92% sensitive and the scan can be normal early. Imaging first costs the minutes that decide the outcome.' },
          { text: 'Treat the vomiting with ondansetron and watch', feedback: 'Vomiting that begins during treatment is a warning sign, not a side effect to manage.' },
          { text: 'Give a fluid bolus for the rising blood pressure', feedback: 'A rising pressure with a falling pulse is the Cushing response, so more volume is exactly wrong.' },
        ],
      },
      {
        prompt: 'She improves after the hypertonic saline. The family ask why this happened to her and not to the adults on the unit.',
        choices: [
          { text: 'Explain that overt brain injury affects 0.5 to 0.9% of children with DKA and almost never adults, with risks set at arrival: a urea nitrogen over 20, a pH under 7.1 and a very low pCO2', correct: true, feedback: 'Right, and all three were present when she walked in. It is a disease of the child\u2019s brain in DKA, not a treatment error to apportion.' },
          { text: 'Tell them the fluid was run too fast', feedback: 'PECARN compared fast and slow, 0.45% and 0.9%, in 1389 episodes and found no difference in brain injury or mental status.' },
          { text: 'Say it cannot be predicted at all', feedback: 'The risk markers are known and were on her first blood gas.' },
          { text: 'Explain it was caused by the insulin dose', feedback: 'No insulin bolus was given and the rate was standard; insulin dose is not the identified risk.' },
        ],
      },
    ],
    takeaway: 'In a child, the first gas tells you the brain-injury risk, and anything new in the head during treatment is treated before it is imaged.', src: ['mt-ispad', 'mt-fluid', 'mt-cps'],
  },
];

/* ═════════════════ 2. Low glucose, adrenal and thyroid crises ═════════════════ */

const gluTopic: Topic = {
  id: 'glucose-hormones', name: 'Low glucose, adrenal and thyroid crises', short: 'Glucose', pillar: 'metabolic', hue: 45, icon: 'Zap',
  oneLiner: 'Four bedside emergencies where the hormone, not the organ, is failing: sugar, steroid, storm and the frozen thyroid.',
  bigIdeas: [
    'Check the glucose in every altered patient, every fitting child and every floppy baby. It is the one reversible cause you can fix in sixty seconds.',
    'In a child the blood you draw before the sugar goes in is often the only chance to find out why: the critical sample.',
    'Shock that ignores fluid and pressors, with a low sodium, a high potassium and a low glucose, is adrenal crisis until hydrocortisone says otherwise.',
    'Hydrocortisone in a suspected crisis goes in before any test result, and no test is spoiled by giving it.',
    'In thyroid storm the order of the drugs matters: block synthesis first, iodine an hour later.',
    'A sulfonylurea will put the glucose down again hours after you have fixed it, so the admission is for the drug, not the number.',
  ],
  tools: ['sugar-fix', 'adrenal-crisis', 'storm-score'],
  facts: [
    F('The words', '- **Hypoglycaemia**: in a child, abnormal below 40 mg/dL in the first days of life and below 50 mg/dL after that; symptoms usually appear below 60 mg/dL. Many services treat below 54 mg/dL (3.0 mmol/L) when there are symptoms and below 47 mg/dL (2.6 mmol/L) whatever the child looks like.\n- **Critical sample**: the blood and first urine taken while the glucose is still low, which is what makes a diagnosis possible.\n- **Adrenal crisis**: shock, vomiting or collapse in someone whose adrenal output cannot rise, whether from the gland (primary), the pituitary (secondary) or from steroids they have been taking (induced).\n- **Thyroid storm**: thyrotoxicosis with fever, a racing or fibrillating heart, agitation or coma, and gut failure.\n- **Myxedema coma**: the opposite, with hypothermia, slow breathing and a low sodium.', ['saem', 'rchhypo', 'bwps', 'myx']),
    F('Why the glucose fell, by age', '- **Newborn**: small or premature, cold, septic, the infant of a diabetic mother, or congenital hyperinsulinism. A baby who vomits and collapses in week two is congenital adrenal hyperplasia until the electrolytes come back.\n- **Toddler and young child**: accelerated starvation after a day of not eating with a virus, an inborn error of metabolism, adrenal insufficiency, or a swallowed tablet ([[poisoning]]).\n- **Older child and adolescent**: insulin, alcohol, an eating disorder, insulinoma, adrenal insufficiency.\n- **Adult**: insulin or a sulfonylurea, alcohol with no food, sepsis, liver failure, adrenal insufficiency.\n- Ketones answer the question fastest: no ketones with a low glucose means hyperinsulinism or a fatty acid oxidation defect.', ['rchhypo', 'saem', 'hopkins']),
    F('Dextrose: the dose, and the vein', 'Give 0.25 to 0.5 g/kg.\n- **10% dextrose**: 2.5 to 5 mL/kg. The first choice under a year, and kind to any vein. Many paediatric services use a flat 2 mL/kg of 10% as the first bolus.\n- **25% dextrose**: 1 to 2 mL/kg, acceptable over a year, pushed slowly.\n- **50% dextrose**: 0.5 to 1 mL/kg, adults and adolescents only, through a large vein; 50 mL is the usual adult bolus.\n- Recheck at 15 and 30 minutes, aiming above 72 mg/dL (4.0 mmol/L). If it keeps falling, run 10% dextrose at about 1.5 times maintenance, which gives roughly 6 to 8 mg/kg/min.\n- Awake and able to swallow: 15 g of oral glucose, or 0.2 g/kg in an infant.', ['saem', 'rchhypo']),
    F('Glucagon, and what it cannot do', 'Glucagon only works if there is glycogen in the liver. It does nothing in starvation, in adrenal insufficiency or after days of poor intake, and it is a bridge to dextrose, never a substitute.\n- Intramuscular: 0.5 mg under 20 kg, 1 mg at 20 kg or more.\n- Nasal glucagon 3 mg, one spray in one nostril, licensed from 1 year; repeat once after 15 minutes from a new device.\n- Contraindicated in pheochromocytoma and insulinoma.\n- The old Lilly emergency kit stopped being made at the end of 2022; the generic kit, the nasal powder and the autoinjectors are what families now carry, so ask which one they have.', ['baqsimi', 'saem', 'kitgone'], { updated: 'Updated 2026' }),
    F('The critical sample', 'Draw it while the glucose is low, but never let it delay the sugar. In priority order: glucose, beta-hydroxybutyrate, insulin and C-peptide, cortisol, growth hormone, lactate, then free fatty acids, ammonia, acylcarnitine and amino acid profile, and the first urine for organic acids and ketones.\n- At a glucose under 50 mg/dL, hyperinsulinism is shown by insulin above 2 microunits/mL, beta-hydroxybutyrate under 1.8 mmol/L, free fatty acids under 1.7 mmol/L, and a glucose rise of more than 30 mg/dL after glucagon. The insulin itself is often falsely low, so the two suppressed fuels are the sensitive pair.\n- Without ketones and free fatty acids the diagnosis is usually lost: the child will have to be starved in hospital to get the same sample again.', ['hopkins', 'rchhypo']),
    F('Sulfonylurea and the glucose that comes back', 'A sulfonylurea or meglitinide makes the pancreas release insulin for as long as the drug is there, so dextrose alone causes another insulin surge and another fall. Hypoglycaemia from glibenclamide can start up to 12 hours after the tablet.\n- **Octreotide** switches the release off: adults 50 mcg under the skin or by vein every 6 hours; children 1 mcg/kg (maximum 50 mcg) every 6 hours.\n- Hourly glucose while treating and for 16 to 24 hours after stopping; observe at least 24 hours from ingestion, and longer if dextrose or octreotide was needed recently.\n- A single child\u2019s tablet can do this, so a toddler who has found a grandparent\u2019s tablets is admitted, not discharged ([[poisoning]]).', ['octreo', 'saem']),
    F('Recognising adrenal crisis', 'The triad in a primary crisis is a low sodium, a high potassium and a low glucose, with shock that does not answer fluid or pressors. Other clues: dark creases, scars or gums, vomiting in someone on long-term steroids, weight loss, a craving for salt, or an unexplained fever.\n- Steroid-induced crisis has the same picture without the pigment and usually without the high potassium, because aldosterone is intact.\n- Treat on suspicion. A cortisol drawn before the first dose is useful, but nothing waits for it.', ['endo16', 'rchadrenal', 'ese24']),
    F('Hydrocortisone in a crisis', '- **Adults**: 100 mg by vein at once, then 200 mg over 24 hours by infusion (or 50 mg every 6 hours), and 100 mg/day the next day. A litre of isotonic saline in the first hour, then by need.\n- **Children by age**: birth to 6 weeks 25 mg, then 5 to 10 mg every 6 hours; 6 weeks to 2 years 25 mg then 10 mg; 3 to 6 years 50 mg then 12.5 mg; 7 to 12 years 50 mg then 25 mg; over 12 years 100 mg then 25 mg.\n- **By surface area**: 50 to 100 mg/m2 as the bolus, then 50 to 100 mg/m2/day in 6-hourly doses.\n- Fluid in a child: 0.9% saline 10 to 20 mL/kg, repeated to 60 mL/kg in the first hour in shock, then deficit and maintenance over 24 hours with saline and 5% glucose. Keep the sodium rise under 8 mmol/L in 24 hours.\n- Hydrocortisone at this dose covers the mineralocorticoid need, so fludrocortisone is not part of the resuscitation.', ['endo16', 'rchadrenal'], { varies: true }),
    F('Who is at risk, and the sick day rule', 'Steroids suppress the axis above roughly 4 to 6 mg of prednisone (15 to 25 mg of hydrocortisone) a day for 3 to 4 weeks or longer, and the 2024 guideline says to treat a suspected crisis with parenteral steroid and fluid whatever the drug\u2019s type, route or dose, including inhaled and topical treatment and joint injections in the last 2 months.\n- Sick day rule at home: double the usual dose above 38 C and triple it above 39 C, until recovery.\n- Vomiting that keeps anything from staying down is a crisis in waiting: hydrocortisone by injection, 100 mg for an adult, 50 mg/m2 for a child (about 25 mg for an infant, 50 mg at school age, 100 mg for an adolescent).\n- Morning cortisol above 300 nmol/L (10 mcg/dL) means the axis has recovered; below 150 nmol/L (5 mcg/dL) it has not.', ['ese24', 'endo16'], { updated: 'Updated 2025' }),
    F('The salt-losing baby', 'A newborn in the second or third week with vomiting, poor weight gain, shock, sodium 120s, potassium 7 and a low glucose has congenital adrenal hyperplasia until proved otherwise. Atypical or virilised genitalia makes it near certain, but a boy looks entirely normal, which is why boys present collapsed.\n- Take the sample (cortisol, ACTH, 17-hydroxyprogesterone, aldosterone, renin, paired urine), then give hydrocortisone 25 mg and saline 10 to 20 mL/kg at once.\n- Give dextrose for the glucose and treat the potassium on its ECG ([[potassium]]).\n- Newborn screening finds most, but the result can arrive after the collapse.', ['rchadrenal', 'endo16']),
    F('Scoring thyroid storm', 'The Burch-Wartofsky scale is a prompt, not a gate: temperature 5 to 30 points, central nervous system 0 to 30, gut 0 to 20, heart rate 5 to 25, heart failure 0 to 15, atrial fibrillation 10, a precipitant 10. Under 25 storm is unlikely, 25 to 44 impending, 45 to 60 likely, over 60 highly likely. Where an intercurrent illness cannot be separated from the thyrotoxicosis, the higher value is given, because the treatment is safer than the disease. Triggers: infection, surgery, trauma, iodinated contrast, stopping the antithyroid drug, labour.', ['bwps']),
    F('Storm: the drugs, and why iodine waits', '- **Block synthesis**: propylthiouracil 500 to 1000 mg then 250 mg every 4 hours (another regimen gives 600 mg then 200 to 400 mg every 6 to 8 hours), or thiamazole 20 mg every 6 hours. Propylthiouracil also blocks T4 to T3 conversion.\n- **Iodine about an hour later**: saturated potassium iodide 5 drops (250 mg) every 6 hours, or sodium iodide 1 g by vein over 12 to 24 hours. Given first, iodine feeds a gland that is still making hormone.\n- **Block the periphery**: propranolol 60 to 80 mg every 4 hours by mouth, or 0.5 to 1 mg by vein over 10 to 15 minutes, never faster than 1 mg a minute; esmolol where the heart is failing. Extreme care in asthma or failure.\n- **Steroid**: hydrocortisone 300 mg then 100 mg every 8 hours, or dexamethasone 2 mg every 6 hours.\n- **Cool** with paracetamol 650 mg and surface cooling, never salicylates, which push free hormone up.\n- Refractory: cholestyramine up to 4 g every 6 hours, plasmapheresis, thyroidectomy. In pregnancy esmolol and hydrocortisone are preferred, atenolol and lithium avoided, and delivery is not the treatment ([[late-pregnancy]]).', ['storm', 'msdstorm', 'pregstorm'], { varies: true }),
    F('Myxedema coma', 'Hypothermia, a slow pulse, slow breathing with CO2 retention, a low sodium, a low glucose and a drowsy or comatose patient, usually an older woman in winter after a sedative, an infection or a stroke. Mortality is 20 to 50%.\n- Levothyroxine 300 to 500 mcg by vein, then 1.6 mcg/kg/day; or 200 to 300 mcg with 10 to 25 mcg of T3. Liothyronine 2.5 to 10 mcg every 8 hours in severe cases, with caution in old age and heart disease.\n- **Hydrocortisone 100 mg every 8 hours before the thyroid hormone**, because thyroid replacement can precipitate an adrenal crisis.\n- Warm passively with blankets. Active surface warming opens the peripheral vessels and drops the pressure.\n- Treat the hyponatraemia with mild fluid restriction; 3% saline only for severe symptoms.', ['myx'], { varies: true }),
  ],
  traps: [
    'Giving the sugar before the critical sample in a child whose hypoglycaemia has no explanation.',
    'Trusting glucagon in a starved or steroid-dependent patient, where there is no glycogen to release.',
    'Discharging a child or an older adult after a sulfonylurea hypoglycaemia has corrected once.',
    'Waiting for a cortisol result before giving hydrocortisone in shock that fluid and pressors will not lift.',
    'Giving iodine first in thyroid storm, before the synthesis block.',
    'Giving thyroid hormone before steroid in myxedema coma, or warming the patient actively.',
  ],
};
const gluQ: Question[] = [
  Q('glucose-hormones', 1, 'A 14 kg 3-year-old is brought in fitting. Capillary glucose reads 32 mg/dL. He has had a viral illness and eaten little for a day. What goes in, and in what order?', ['50% dextrose 14 mL, then take bloods', 'Glucagon 1 mg intramuscularly while waiting for intravenous access', 'Oral glucose gel between the cheek and gum', '10% dextrose 35 to 70 mL, with the critical sample drawn first', 'Hydrocortisone 50 mg before any dextrose'], 3, 'The dose is 0.25 to 0.5 g/kg, which is 2.5 to 5 mL/kg of 10%, and a child with unexplained hypoglycaemia needs the critical sample taken at the same moment, not afterwards. 50% dextrose is sclerosing and is not for small children. Glucagon needs liver glycogen that a fasting toddler has already used, and oral anything is unsafe in a fitting child.', ['saem', 'rchhypo', 'hopkins']),
  Q('glucose-hormones', 2, 'A 72-year-old on glibenclamide has had three hypoglycaemic episodes despite 50 mL of 50% dextrose each time. What changes the course?', ['A continuous 10% dextrose infusion alone', 'Glucagon 1 mg intramuscularly every 4 hours', 'Octreotide 50 mcg under the skin every 6 hours', 'Hydrocortisone 100 mg by vein', 'Discharge once the glucose has stayed above 70 for 2 hours'], 2, 'Each dextrose bolus triggers another sulfonylurea-driven insulin release, so octreotide, which switches that release off, is the treatment. Dextrose alone keeps the cycle going; glucagon depends on glycogen and would also stimulate insulin. Hydrocortisone is for adrenal crisis, and the drug outlasts any two-hour observation.', ['octreo']),
  Q('glucose-hormones', 3, 'A 19-day-old boy is grey, floppy and vomiting. Sodium 121, potassium 7.3, glucose 38 mg/dL. What are the first three things?', ['Critical sample, then hydrocortisone 25 mg, saline and dextrose', 'Antibiotics and a lumbar puncture first, then hydrocortisone once sepsis is covered', 'Potassium binder, insulin with glucose, then an endocrine referral', 'Fludrocortisone and oral salt', 'Echocardiogram before any treatment'], 0, 'This is a salt-losing crisis of congenital adrenal hyperplasia: the sample goes off, then hydrocortisone, saline and dextrose. Sepsis is treated alongside, but antibiotics and a lumbar puncture come after the steroid in a collapsed baby with these electrolytes. Insulin with glucose is for a hyperkalaemic ECG and does nothing for the cause, and fludrocortisone has no place in the resuscitation when hydrocortisone is given at stress dose.', ['rchadrenal', 'endo16']),
  Q('glucose-hormones', 4, 'A 46-year-old woman is febrile at 39.6 C, agitated, vomiting, with atrial fibrillation at 148 after a chest infection. Burch-Wartofsky 70. Which order is correct?', ['Iodine first, then propylthiouracil an hour later, then propranolol and cooling', 'Propranolol alone until the thyroid results return', 'Aspirin for the fever, then antithyroid drugs', 'Propylthiouracil, iodine about an hour later, propranolol and hydrocortisone', 'Radioiodine the same day'], 3, 'Synthesis is blocked first; iodine given before that feeds a gland still making hormone. Propranolol and hydrocortisone go in alongside. Aspirin displaces hormone from its binding protein and raises the free level, so paracetamol is used. Radioiodine is definitive treatment weeks later, not in the storm.', ['storm', 'msdstorm']),
  Q('glucose-hormones', 5, 'A 61-year-old with rheumatoid arthritis takes prednisone 7.5 mg daily. She has vomited for a day, is cold and clammy with a blood pressure of 78/40 that does not move after 2 litres. Potassium 4.6, sodium 133, glucose 58. What is the single best next step?', ['Noradrenaline infusion and a central line', 'Hydrocortisone 100 mg by vein now', 'A random cortisol, then decide', 'A short Synacthen test in the department', 'Broad antibiotics alone'], 1, 'Prednisone of 7.5 mg for more than a few weeks is above the suppression threshold, and the 2024 guideline says to treat a suspected crisis with parenteral steroid and fluid whatever the drug or dose. A pressor without steroid rarely works in this state, and a cortisol or a stimulation test delays the only treatment that lifts the pressure. Antibiotics are given too, but not instead.', ['ese24', 'endo16']),
  Q('glucose-hormones', 6, 'An 82-year-old woman is found at home at 31.5 C, pulse 44, somnolent, sodium 126, glucose 54, with a thyroidectomy scar. Which is the dangerous mistake?', ['Giving hydrocortisone 100 mg before levothyroxine', 'Levothyroxine 300 mcg by vein before any steroid', 'Warming her passively with blankets', 'Looking for an infection as the trigger', 'Mild fluid restriction for the sodium of 126'], 1, 'Thyroid hormone raises metabolic demand and can precipitate an adrenal crisis, so hydrocortisone goes first. Passive warming is right, because active surface warming vasodilates and drops the pressure. Searching for a trigger and treating the sodium gently are both correct.', ['myx']),
  Q('glucose-hormones', 7, 'Which single finding at a glucose of 44 mg/dL points to hyperinsulinism rather than accelerated starvation?', ['Beta-hydroxybutyrate 3.4 mmol/L', 'Free fatty acids 2.6 mmol/L with a normal cortisol response', 'Cortisol 18 mcg/dL', 'Ketones 0.4 with free fatty acids 0.9 mmol/L', 'Lactate 1.2 mmol/L'], 3, 'Insulin switches off both ketone production and fat breakdown, so suppressed ketones with suppressed free fatty acids during hypoglycaemia is the signature; the insulin level itself is often falsely low. High ketones and high free fatty acids are the normal fasting response of accelerated starvation. A cortisol of 18 is an adequate stress response, and a normal lactate excludes nothing.', ['hopkins']),
];
const gluFc = C('glucose-hormones', [
  ['Hypoglycaemia in a child', 'Abnormal below 40 mg/dL in the newborn and below 50 mg/dL after that; symptoms usually below 60 mg/dL.'],
  ['Dextrose dose', '0.25 to 0.5 g/kg: 2.5 to 5 mL/kg of 10%, 1 to 2 mL/kg of 25%, 0.5 to 1 mL/kg of 50%. Under 1 year, use 10%.'],
  ['Glucagon dose', '0.5 mg under 20 kg, 1 mg at 20 kg or more, intramuscularly. Nasal 3 mg from 1 year. Useless without liver glycogen.'],
  ['Critical sample', 'Glucose, beta-hydroxybutyrate, insulin and C-peptide, cortisol, growth hormone, lactate, free fatty acids, acylcarnitine, and the first urine.'],
  ['Hyperinsulinism at a glucose under 50', 'Insulin above 2 microunits/mL, ketones under 1.8, free fatty acids under 1.7, glucose rise over 30 mg/dL after glucagon.'],
  ['Octreotide', 'Adults 50 mcg every 6 hours; children 1 mcg/kg (maximum 50 mcg) every 6 hours, for sulfonylurea or meglitinide hypoglycaemia.'],
  ['Adrenal crisis, adult', 'Hydrocortisone 100 mg by vein, then 200 mg over 24 hours, with a litre of isotonic saline in the first hour.'],
  ['Adrenal crisis, child', '25 mg under 2 years, 50 mg at 3 to 12, 100 mg over 12; or 50 to 100 mg/m2, then the same over 24 hours in 6-hourly doses.'],
  ['Burch-Wartofsky bands', 'Under 25 unlikely, 25 to 44 impending, 45 to 60 likely, over 60 highly likely.'],
  ['Myxedema coma order', 'Hydrocortisone 100 mg every 8 hours first, then levothyroxine 300 to 500 mcg by vein. Warm passively.'],
]);
const gluCases: CaseFile[] = [
  {
    id: 'case-glucose-hormones-1', topic: 'glucose-hormones', title: 'Floppy at nineteen days', setting: 'A 19-day-old boy, breastfed, brought in grey and sleepy after two days of vomiting. Weight is 200 g below birth weight. Capillary refill 4 seconds, heart rate 186, no fever. Dark skin with no obvious pigment change; the genitalia look ordinary.',
    steps: [
      {
        prompt: 'Point of care results are back while the nurse is siting a cannula. What do you suspect, and what goes in first?',
        data: data([['Glucose', '38 mg/dL', 'low'], ['Sodium', '121 mmol/L', 'low'], ['Potassium', '7.3 mmol/L', 'high'], ['pH', '7.22', 'low'], ['Lactate', '3.1 mmol/L', 'high']]),
        choices: [
          { text: 'Salt-losing adrenal crisis: critical sample, then hydrocortisone 25 mg, saline 20 mL/kg and 10% dextrose 2 mL/kg', correct: true, feedback: 'Right. Low sodium, high potassium and low glucose in a baby of this age is congenital adrenal hyperplasia until the hormones say otherwise, and a boy looks entirely normal.' },
          { text: 'Pyloric stenosis: saline boluses and an ultrasound', feedback: 'Pyloric stenosis gives a low chloride with a high bicarbonate, not a low sodium with a high potassium and an acidosis.' },
          { text: 'Sepsis only: antibiotics and a lumbar puncture before anything else', feedback: 'Sepsis is treated in parallel, but in a collapsed baby with this electrolyte triad the hydrocortisone cannot wait for a tap.' },
          { text: 'Give insulin with glucose for the potassium of 7.3 first', feedback: 'That treats a number and leaves the cause. The crisis dose of hydrocortisone with saline is what brings the potassium down here.' },
        ],
      },
      {
        prompt: 'The registrar worries that hydrocortisone will spoil the hormone results.',
        choices: [
          { text: 'Draw cortisol, ACTH, 17-hydroxyprogesterone, aldosterone and renin now, then give the steroid without waiting', correct: true, feedback: 'Correct. One sample before the first dose preserves the diagnosis, and nothing after that is worth a delay.' },
          { text: 'Wait for the laboratory cortisol before the first dose', feedback: 'That is an hour of shock for a result that will not change the treatment.' },
          { text: 'Give dexamethasone instead so the cortisol assay stays clean', feedback: 'Dexamethasone has no mineralocorticoid effect, and this baby is losing salt. Hydrocortisone at stress dose covers both.' },
          { text: 'Send only a newborn screening repeat', feedback: 'The screen may take days and the baby is collapsing now.' },
        ],
      },
      {
        prompt: 'The ECG shows peaked T waves with a normal QRS. Potassium is still 7.0 after the first saline.',
        data: data([['Potassium', '7.0 mmol/L', 'high'], ['ECG', 'peaked T, QRS 70 ms'], ['Heart rate', '164', 'high'], ['Glucose', '92 mg/dL']]),
        choices: [
          { text: 'Calcium gluconate 0.68 mL/kg, recheck the ECG', correct: true, feedback: 'Reasonable: calcium protects the membrane while the steroid and salt fix the cause, and the ECG is rechecked to see the T waves settle.' },
          { text: 'Salbutamol and insulin with glucose, no calcium', feedback: 'They shift potassium but leave the membrane unprotected while the level is still 7.0 with ECG change.' },
          { text: 'Resonium by mouth and wait', feedback: 'Far too slow for a level of 7.0 with ECG changes, and binders are avoided where the gut is not working.' },
          { text: 'Nothing: the hydrocortisone will fix it', feedback: 'It will, over hours. With ECG change at 7.0 the membrane needs cover now.' },
        ],
      },
      {
        prompt: 'By hour 6 he is pink, feeding and the potassium is 5.4. The parents ask what happens next and whether their next baby is at risk.',
        choices: [
          { text: 'Admit on hydrocortisone, then oral replacement with fludrocortisone and endocrine follow-up', correct: true, feedback: 'Right. Fludrocortisone belongs to the maintenance phase, not the resuscitation, and the family needs the genetics explained by the endocrine team.' },
          { text: 'Discharge with oral hydrocortisone and a clinic letter', feedback: 'A first crisis needs admission: the salt and glucose have to be shown stable off the drip.' },
          { text: 'Stop the steroid now that the numbers are normal', feedback: 'The numbers are normal because of the steroid. Stopping it brings the crisis straight back.' },
          { text: 'Tell them it was a one-off illness with no bearing on future children', feedback: 'Congenital adrenal hyperplasia is inherited, and saying otherwise denies the family the counselling they are owed.' },
        ],
      },
    ],
    takeaway: 'A vomiting baby in the second or third week with a low sodium, a high potassium and a low glucose gets the sample, then hydrocortisone, salt and sugar, before any imaging or tap.', src: ['mt-rchadrenal', 'mt-endo16'],
  },
  {
    id: 'case-glucose-hormones-2', topic: 'glucose-hormones', title: 'Burning up after a chest infection', setting: 'A 46-year-old woman with Graves disease stopped her carbimazole three weeks ago because of a sore throat. Today she is confused and vomiting. Temperature 39.6 C, heart rate 148 and irregular, blood pressure 104/52, crackles at the right base.',
    steps: [
      {
        prompt: 'Score her and decide whether this is storm.',
        data: data([['Temperature', '39.6 C (103.3 F)', 'high'], ['Heart rate', '148, atrial fibrillation', 'high'], ['Mental state', 'delirious', 'high'], ['Gut', 'vomiting', 'high'], ['Chest', 'right basal crackles']]),
        choices: [
          { text: 'About 95: storm highly likely, treat now', correct: true, feedback: 'Yes: 25 for temperature, 20 for delirium, 10 for vomiting, 25 for a rate of 148, 10 for fibrillation and 10 for the precipitant. Over 60 is highly likely, and the score is a prompt to treat, not a gate.' },
          { text: 'Wait for the free T4 and TSH before scoring', feedback: 'The score is clinical for a reason: the laboratory values do not separate storm from uncomplicated thyrotoxicosis.' },
          { text: 'This is sepsis from pneumonia alone', feedback: 'Pneumonia is the trigger, and where illness and thyrotoxicosis cannot be separated the higher score is given, because the treatment is safer than missing the storm.' },
          { text: 'Score under 25: unlikely', feedback: 'Recount: temperature and heart rate alone give 50.' },
        ],
      },
      {
        prompt: 'What is given, and in what order, in the first hour?',
        choices: [
          { text: 'Propylthiouracil 500 to 1000 mg, propranolol and hydrocortisone 300 mg, with iodine about an hour after the propylthiouracil', correct: true, feedback: 'Correct. Synthesis is blocked first, the periphery and the adrenal are covered at once, and the iodine follows so it cannot feed the gland.' },
          { text: 'Saturated potassium iodide first, then propylthiouracil', feedback: 'Iodine given to a gland that is still making hormone supplies the substrate. It waits about an hour.' },
          { text: 'Propranolol alone, with antibiotics for the pneumonia', feedback: 'Beta blockade treats the symptoms and leaves the hormone and the adrenal unaddressed.' },
          { text: 'Aspirin for the fever and carbimazole restarted at her old dose', feedback: 'Salicylates displace hormone from its binding protein and raise the free level; paracetamol and cooling are used instead.' },
        ],
      },
      {
        prompt: 'Two hours later she is in fast atrial fibrillation at 160 with crackles to both mid-zones and a blood pressure of 92/48.',
        data: data([['Heart rate', '160', 'high'], ['Blood pressure', '92/48', 'low'], ['Chest', 'crackles to mid-zones', 'high'], ['Oxygen saturation', '91% on air', 'low']]),
        choices: [
          { text: 'Esmolol infusion, and treat the failure', correct: true, feedback: 'Right: she needs rate control and the heart is failing, so a short-acting drug that can be switched off is the safer way in.' },
          { text: 'Give a larger oral dose of propranolol', feedback: 'In a failing heart a long-acting oral beta blocker cannot be taken back if the output falls.' },
          { text: 'Stop all beta blockade and give digoxin alone', feedback: 'Digoxin works poorly in thyrotoxicosis and leaves the adrenergic drive untreated.' },
          { text: 'Cardiovert her immediately', feedback: 'The fibrillation is driven by the hormone; without treating the storm she reverts, and she is not peri-arrest.' },
        ],
      },
      {
        prompt: 'She improves over 24 hours. The intensive care team ask what would be next if she had not.',
        choices: [
          { text: 'Cholestyramine, plasmapheresis, then thyroidectomy', correct: true, feedback: 'That is the refractory ladder: bind the hormone in the gut, then take it out of the plasma, then remove the gland.' },
          { text: 'Lithium carbonate as the next agent in anyone', feedback: 'Lithium is used in some settings but is contraindicated in pregnancy, and it is not the standard next step here.' },
          { text: 'Radioiodine during the storm', feedback: 'Definitive treatment comes weeks later, once she is euthyroid.' },
          { text: 'Doubling the iodine and stopping the propylthiouracil', feedback: 'Stopping the synthesis block while loading iodine is how the storm is fed.' },
        ],
      },
    ],
    takeaway: 'Storm is a clinical diagnosis you treat in a fixed order: block synthesis, cover the adrenal, blunt the periphery, and give iodine an hour later.', src: ['mt-bwps', 'mt-storm', 'mt-msdstorm'],
  },
];

/* ═════════════════ 3. Potassium ═════════════════ */

const kTopic: Topic = {
  id: 'potassium', name: 'Potassium', short: 'Potassium', pillar: 'metabolic', hue: 265, icon: 'Activity',
  oneLiner: 'The number matters less than the ECG and the speed it got there: protect the membrane, shift it, then take it out of the body.',
  bigIdeas: [
    'A potassium of 6.2 that rose over a week looks nothing like a 6.2 that rose in an hour from a crush injury.',
    'The ECG is insensitive and does not track the level, so a normal ECG never makes a high potassium safe.',
    'Calcium moves no potassium at all. It buys the twenty minutes the other drugs need.',
    'Insulin is the drug that works and the drug that causes harm: hypoglycaemia is the commonest complication we inflict.',
    'Shifting hides the potassium in cells; only dialysis, binders and urine take it out of the body.',
    'In hypokalaemia, magnesium is half the treatment: without it the potassium pours straight back into the urine.',
  ],
  tools: ['k-ecg', 'k-treat', 'k-replete'],
  facts: [
    F('The words and the bands', '- Normal potassium is 3.5 to 5.0 mEq/L (mEq/L and mmol/L are the same thing here).\n- **Adults**: mild 5.5 to 5.9, moderate 6.0 to 6.4, severe 6.5 or more. Treatment is started at 5.5 or above, a 12-lead ECG at 6.0 or above, continuous monitoring at 6.5 or above or with any ECG change.\n- **Children**: high above 5.5 (above 6.0 in a neonate); mild 5.5 to 6.0, moderate 6.1 to 7.0, severe above 7.0.\n- **Hypokalaemia**: mild 3.0 to 3.4, moderate 2.5 to 3.0, severe 2.0 to 2.4, critical under 2.0.\n- **Pseudohyperkalaemia**: a false high from haemolysis in the tube, a long tourniquet, fist clenching, or a very high white cell or platelet count.', ['ukka', 'rchhyperk', 'rchhypok', 'afp23k']),
    F('Why it kills', 'Potassium sets the resting membrane potential. As it rises the cell sits closer to threshold, the sodium channels inactivate, conduction slows and the heart becomes an unexcitable mass: peaked T waves, a long PR, flat then absent P waves, a widening QRS, then a sine wave, ventricular fibrillation, pulseless electrical activity or asystole. The speed of the rise decides how far along that sequence a given number sits, which is why a dialysis patient walks around at 6.5 and a crush injury arrests at the same level.', ['ukka', 'afp23k']),
    F('What the ECG is worth', 'ECG changes are insensitive and do not track the level, so urgent treatment never rests on the ECG alone, and a normal tracing does not remove the risk. Used the other way round it is excellent: a wide QRS or a sine wave at any level means calcium now. In children too, a normal ECG does not remove the risk of arrhythmia. Get the 12-lead at 6.0 or above, and put the patient on the monitor at 6.5.', ['afp23k', 'ukka', 'rchhyperk']),
    F('Calcium: the dose and the point', '- 10% calcium **gluconate** 30 mL over 10 minutes, or 10% calcium **chloride** 10 mL over 5 minutes; both carry 6.8 mmol of calcium. Chloride is for arrest and peri-arrest through a large or central line, gluconate for everyone else.\n- Children: gluconate 0.68 mL/kg (maximum 30 mL) or chloride 0.2 mL/kg (maximum 10 mL), over 2 to 5 minutes if unstable and 15 to 20 if stable.\n- Onset is within 3 minutes and it lasts about 30 to 60 minutes, so repeat it if the QRS stays wide.\n- It changes the potassium by nothing. Giving calcium and stopping is the classic error.', ['ukka', 'rchhyperk', 'afp15k'], { updated: 'Updated 2026' }),
    F('What 2025 and 2026 changed about calcium', 'After the ILCOR 2025 review found no evidence either way, the UK guideline moved intravenous calcium from a strong to a weak recommendation (1C to 2C) both in acute hyperkalaemia and in cardiac arrest. The American 2025 guidelines put calcium, bicarbonate and insulin with glucose at class 2b in arrest from suspected hyperkalaemia, and inhaled beta-2 agonists at class 3, no benefit. None of this means stop giving calcium to a patient with a wide QRS: it means the certainty behind it was never as high as the teaching implied.', ['ukka', 'aha25'], { updated: 'Updated 2026', varies: true }),
    F('Shift: insulin, salbutamol, bicarbonate', '- **Insulin with glucose**: 10 units of soluble insulin with 25 g of glucose. If the glucose before treatment is under 126 mg/dL (7.0 mmol/L), follow with 10% glucose at 50 mL/h for 5 hours. Onset about 15 minutes, peak at an hour, lasts 2 hours or so, and drops the potassium 0.7 to 1 mEq/L.\n- Children: 0.1 unit/kg (maximum 10 units) with 5 mL/kg of 10% glucose, then an infusion.\n- **Nebulised salbutamol** 10 to 20 mg, ten times the asthma dose, as an add-on and never alone. Onset about 30 minutes, drops 0.5 to 1 mEq/L. Children: 2.5 mg at 25 kg or less, 5 mg above.\n- **Bicarbonate** is not used routinely; it belongs where a metabolic acidosis is driving the level, and never in the same line as calcium.', ['ukka', 'afp15k', 'rchhyperk', 'aha25'], { varies: true }),
    F('The hypoglycaemia you cause', 'In 700 emergency department adults, hypoglycaemia followed 10 units of insulin in 17.6% and a smaller dose in 11.2%, while the potassium fall was almost the same (1.11 against 0.94 mEq/L) and the dose was not independently associated with the fall. Earlier work found 28.6% against 19.5% for 10 against 5 units. Risks: dialysis, a low pre-treatment glucose, no diabetes, low body weight. Check the glucose at 0, 30, 60, 90, 120, 180, 240, 300 and 360 minutes, because the fall often comes after the department has moved on.', ['insdose', 'ukka'], { updated: 'Updated 2025' }),
    F('Remove: binders and the machine', '- **Sodium zirconium cyclosilicate** 10 g three times a day for up to 72 hours in severe hyperkalaemia, and considered in moderate. **Patiromer** 8.4 g daily. In children, polystyrene sulfonate 0.5 to 1 g/kg every 6 hours (maximum 30 g), avoided where the gut is not working.\n- Both are preferred to old polystyrene sulfonate in chronic use, which the UK guideline dropped for that purpose in 2026.\n- **Dialysis** is urgent for a dialysis patient at 6.5 or more, and is the only certain answer when potassium keeps being produced: crush injury, tumour lysis, no kidneys. Give calcium first even when the machine is ready.\n- Recheck potassium at 1, 2, 4, 6 and 24 hours, because rebound after the shift wears off is the rule.', ['ukka', 'afp23k', 'rchhyperk'], { updated: 'Updated 2026' }),
    F('The digoxin myth', 'Generations were taught that calcium turns a digoxin-toxic heart to stone. In 161 digoxin-toxic patients, 23 received calcium, none developed a significant dysrhythmia in the following hour, and mortality was not raised. The work is retrospective, so the honest position is that calcium is not clearly dangerous here and the definitive treatment of digoxin toxicity with hyperkalaemia is digoxin-specific antibody ([[poisoning]]).', ['dig'], { updated: 'Updated 2025', varies: true }),
    F('Replacing a low potassium', '- **By mouth** whenever the patient can swallow and the ECG is normal: adults 40 to 100 mmol a day in divided doses; children 1 to 2 mmol/kg a dose, maximum 20 mmol, up to 5 mmol/kg a day.\n- **By vein**: adults 20 to 40 mmol in a litre of saline, usual maximum 20 mmol/h, with continuous monitoring above 10 mmol/h. Children 0.2 mmol/kg/h on a ward (maximum 10 mmol/h) and 0.4 mmol/kg/h in critical care (maximum 20 mmol/h).\n- A peripheral line takes up to 40 mmol/L; above 60 mmol/L it is a central line only. Never put potassium in dextrose alone.\n- Serum potassium falls about 0.3 mEq/L for every 100 mEq of total body deficit, so a level of 3.0 means 150 to 200 mEq gone and one bag will not fix it.', ['afp15k', 'rchhypok'], { varies: true }),
    F('Magnesium, and the potassium that will not stay up', 'Low magnesium opens the renal outer medullary potassium channel\u2019s brake, so potassium keeps leaving in the urine whatever you infuse. Any hypokalaemia that resists replacement, and any hypokalaemia with an arrhythmia, gets magnesium measured and replaced at the same time. Low magnesium also sits behind torsades, and the two travel together in diuretic use, alcohol use disorder, diarrhoea and refeeding.', ['afp15k', 'rchhypok']),
    F('Shifts that are not deficits', 'Hypokalaemic periodic paralysis, thyrotoxic periodic paralysis, salbutamol, insulin and alkalosis move potassium into cells without any being lost, so aggressive replacement is followed by a rebound high potassium as the shift reverses. Give small doses, watch the level, treat the trigger. In hyperkalaemia the mirror image is tissue breakdown: crush injury, burns, tumour lysis and rhabdomyolysis release it faster than any shift can hide it, which is where dialysis is decided early. For the paralysing drug given at intubation, see Intubation.', ['afp15k', 'afp23k'], { varies: true }),
  ],
  traps: [
    'Calling a potassium of 6.8 safe because the ECG is normal.',
    'Giving calcium and nothing else, or forgetting that it wears off in 30 to 60 minutes.',
    'Giving 10 units of insulin to a thin dialysis patient with a glucose of 90 and no follow-up glucose checks.',
    'Treating salbutamol as monotherapy for a severe level.',
    'Shifting potassium in a crush injury or tumour lysis and not asking for dialysis early.',
    'Replacing potassium hard in periodic paralysis, then watching it rebound high.',
    'Replacing potassium without ever measuring magnesium.',
  ],
};
const kQ: Question[] = [
  Q('potassium', 1, 'A 66-year-old on haemodialysis missed two sessions. Potassium 7.4 mEq/L, QRS 148 ms, pulse 46. Which order is correct?', ['Calcium gluconate 30 mL, then insulin with glucose, and call dialysis', 'Insulin with glucose, then calcium if the QRS stays wide', 'Nebulised salbutamol 20 mg alone while waiting for dialysis', 'Sodium zirconium cyclosilicate 10 g by mouth', 'Wait for the laboratory potassium before treating, to confirm the point of care reading'], 0, 'A wide QRS with bradycardia is peri-arrest: calcium stabilises the membrane within three minutes, then the shift and the definitive removal follow. Insulin takes 15 minutes to start and does nothing for the membrane in the meantime. Salbutamol is never monotherapy for a severe level, a binder takes hours, and waiting for a confirmatory sample at 7.4 with a wide QRS is how people arrest.', ['ukka', 'afp15k']),
  Q('potassium', 2, 'A 54 kg woman with chronic kidney disease has a potassium of 6.3 and a glucose of 88 mg/dL. She is given insulin with 25 g of glucose. What else must be done?', ['Nothing: 25 g of glucose is enough in all patients', 'Give a second dose of insulin at 2 hours regardless of the level', 'Run 10% glucose at 50 mL/h for 5 hours, with glucose checks', 'Withhold the insulin because the glucose is under 126 mg/dL', 'Give oral glucose tablets only'], 2, 'A pre-treatment glucose under 126 mg/dL is the recognised trigger for a follow-on 10% infusion, because the insulin outlasts the 25 g bolus; low weight and kidney disease add to the risk. Withholding the insulin leaves the potassium untreated when the glucose can simply be supported. Repeat insulin is driven by the repeat level, not the clock, and oral glucose cannot be relied on in this window.', ['ukka', 'insdose']),
  Q('potassium', 3, 'A 14 kg 3-year-old has a potassium of 7.2 with peaked T waves after a crush injury. What is the calcium dose?', ['Calcium chloride 10 mL of 10%', 'Calcium gluconate 10% 30 mL', 'Calcium carbonate by mouth', 'Calcium gluconate 10% 0.68 mL/kg, about 9.5 mL', 'No calcium in children: shift the potassium with insulin first'], 3, 'The paediatric dose is 0.68 mL/kg of 10% gluconate (0.15 mmol/kg) to a maximum of 30 mL, so about 9.5 mL here. The adult volumes of 10 mL of chloride or 30 mL of gluconate are far too much calcium for 14 kg. An oral salt does nothing acutely, and a child with ECG change needs the membrane protected exactly as an adult does.', ['rchhyperk']),
  Q('potassium', 4, 'A 48-year-old is admitted with a potassium of 2.4, magnesium 0.5 mmol/L and frequent ventricular ectopics after six weeks of vomiting. What is the key step beyond potassium?', ['Replace the magnesium at the same time as the potassium', 'Oral potassium 100 mmol as a single dose', 'Give calcium gluconate for the ectopics', 'Start a potassium-sparing diuretic now', 'Correct the metabolic alkalosis with acetazolamide before anything else'], 0, 'Low magnesium keeps potassium leaving in the urine, so replacement fails until it is corrected, and it is itself arrhythmogenic. A single large oral dose is unsafe and would not hold. Calcium does nothing for ectopics driven by a low potassium, a potassium-sparing diuretic is a maintenance decision, and chasing the alkalosis first leaves the two deficits untreated.', ['afp15k', 'rchhypok']),
  Q('potassium', 5, 'Which statement about the hyperkalaemia ECG is correct?', ['Peaked T waves appear reliably above 6.0 mEq/L', 'A normal ECG at a potassium of 6.8 means that treatment can safely wait', 'ECG changes are insensitive and do not track the level', 'A sine wave appears before the QRS widens', 'The ECG is the best guide to how much insulin to give'], 2, 'The 2023 review is explicit that ECG findings are insensitive and do not reliably follow the level, which is why urgent treatment never rests on the ECG alone. Peaked T waves are common but far from reliable, the sine wave is the end of the widening sequence and not its start, and nothing about the tracing sets an insulin dose.', ['afp23k', 'ukka']),
  Q('potassium', 6, 'An 81-year-old taking digoxin has a potassium of 6.9 with a widened QRS. Her level is being checked. Should calcium be given?', ['No: calcium is said to cause a stone heart in any patient taking digoxin', 'Yes: the best series found no dysrhythmia and no excess deaths', 'Only after digoxin-specific antibody has been given', 'Only if the potassium exceeds 8.0', 'Only with a calcium channel blocker alongside'], 1, 'The stone-heart teaching rests on old case reports; the best available series found no dysrhythmia in the hour after calcium and no rise in mortality, so calcium is given for a wide QRS. Digoxin-specific antibody is the definitive treatment and should be sought, but the membrane cannot wait for it. There is no level at which the QRS matters less, and a calcium channel blocker has no role here.', ['dig']),
];
const kFc = C('potassium', [
  ['Adult hyperkalaemia bands', 'Mild 5.5 to 5.9, moderate 6.0 to 6.4, severe 6.5 or more. Act at 5.5, ECG at 6.0, monitor at 6.5.'],
  ['Calcium dose', 'Gluconate 10% 30 mL over 10 min, or chloride 10% 10 mL over 5 min, both 6.8 mmol. Child: 0.68 mL/kg or 0.2 mL/kg.'],
  ['What calcium does to the potassium', 'Nothing. It stabilises the membrane for 30 to 60 minutes while the other drugs work.'],
  ['Insulin with glucose', '10 units with 25 g glucose; 10% glucose at 50 mL/h for 5 h if the glucose is under 126 mg/dL. Drops potassium 0.7 to 1.'],
  ['Salbutamol', '10 to 20 mg nebulised, never alone; drops potassium 0.5 to 1 mEq/L. Child 2.5 mg at 25 kg or less, 5 mg above.'],
  ['Removal', 'Sodium zirconium cyclosilicate 10 g three times a day, patiromer 8.4 g daily, or dialysis. Recheck potassium at 1, 2, 4, 6 and 24 h.'],
  ['Adult potassium replacement', '20 to 40 mmol a litre, maximum 20 mmol/h, monitoring above 10 mmol/h; 40 mmol/L peripherally, above 60 mmol/L centrally.'],
  ['Child potassium replacement', '0.2 mmol/kg/h on a ward (max 10 mmol/h), 0.4 mmol/kg/h in critical care (max 20 mmol/h).'],
  ['Deficit size', 'Serum falls about 0.3 mEq/L per 100 mEq of total body deficit, so 3.0 means 150 to 200 mEq gone.'],
]);
const kCases: CaseFile[] = [
  {
    id: 'case-potassium-1', topic: 'potassium', title: 'Two missed dialysis sessions', setting: 'A 66-year-old man with end-stage kidney disease missed Tuesday and Thursday. He feels weak and his legs are heavy. Pulse 46 and regular, blood pressure 158/84.',
    steps: [
      {
        prompt: 'The point of care potassium is 7.4 and the monitor shows a QRS of 148 ms. What is first?',
        data: data([['Potassium', '7.4 mEq/L', 'high'], ['QRS', '148 ms', 'high'], ['Heart rate', '46', 'low'], ['Bicarbonate', '16 mmol/L', 'low'], ['Glucose', '104 mg/dL']]),
        choices: [
          { text: 'Calcium gluconate 10% 30 mL over 10 minutes, with the dialysis team called at the same time', correct: true, feedback: 'Right. The wide QRS with bradycardia is peri-arrest, calcium works within three minutes, and the only definitive answer in a dialysis patient is the machine.' },
          { text: 'Insulin 10 units with 25 g of glucose first', feedback: 'It takes 15 minutes to start and leaves the membrane unprotected in a patient whose QRS is already 148 ms.' },
          { text: 'Salbutamol 20 mg nebulised while waiting for the laboratory result', feedback: 'Never monotherapy at this level, and the point of care result with a wide QRS is enough to act on.' },
          { text: 'Sodium bicarbonate 100 mmol for the acidosis', feedback: 'Bicarbonate is not routine in acute hyperkalaemia, does little alone, and must not share a line with calcium.' },
        ],
      },
      {
        prompt: 'The QRS narrows to 104 ms. Ten minutes later the ECG starts to widen again.',
        data: data([['QRS', '104 then 126 ms', 'high'], ['Potassium', '7.4 mEq/L (unchanged)', 'high'], ['Time since calcium', '35 minutes']]),
        choices: [
          { text: 'Repeat calcium, then insulin with glucose', correct: true, feedback: 'Yes. Calcium lasts 30 to 60 minutes and moves no potassium, so it can be repeated while the shift is started.' },
          { text: 'Nothing: calcium has already been given once', feedback: 'That misreads what calcium does. It is a holding measure, repeatable, and it never changed the level.' },
          { text: 'Give a binder by mouth and reassess in 4 hours', feedback: 'Hours is the wrong timescale for a QRS that is widening again.' },
          { text: 'Start 10% glucose alone', feedback: 'Glucose without insulin does not shift potassium.' },
        ],
      },
      {
        prompt: 'He gets 10 units of insulin with 25 g of glucose. What must be arranged before he leaves for dialysis?',
        data: data([['Weight', '58 kg'], ['Pre-treatment glucose', '104 mg/dL'], ['Diabetes', 'none']]),
        choices: [
          { text: 'Glucose checks to 6 hours, 10% infusion ready', correct: true, feedback: 'Correct: dialysis dependence, no diabetes and low weight are the hypoglycaemia risks, and the fall often comes once the patient has left the department.' },
          { text: 'A single glucose check at 1 hour', feedback: 'The insulin outlasts the 25 g bolus; a single early check misses the trough.' },
          { text: 'No checks, because dialysate contains glucose', feedback: 'That is not a substitute for monitoring a patient who has had 10 units of insulin.' },
          { text: 'Checks only if he feels unwell', feedback: 'Symptoms are blunted in uraemia and absent if he is asleep.' },
        ],
      },
      {
        prompt: 'After dialysis the potassium is 3.9. The renal registrar asks whether he needs a binder for discharge.',
        choices: [
          { text: 'A binder does not replace attendance; ask why', correct: true, feedback: 'Right. Sodium zirconium cyclosilicate or patiromer helps chronically, but the reason for the missed sessions is the actual problem to solve.' },
          { text: 'Sodium polystyrene sulfonate long term', feedback: 'The 2026 UK update dropped calcium resonium for chronic use in favour of the newer binders.' },
          { text: 'No follow-up needed now that the level is normal', feedback: 'He will be back at 7 within a week on the same pattern.' },
          { text: 'Daily insulin and glucose at home', feedback: 'Shifting potassium at home is unsafe and does not remove any from the body.' },
        ],
      },
    ],
    takeaway: 'Calcium holds the membrane, insulin shifts, dialysis cures, and the glucose you have to chase for six hours afterwards is yours.', src: ['mt-ukka', 'mt-insdose', 'mt-afp15k'],
  },
  {
    id: 'case-potassium-2', topic: 'potassium', title: 'A teenager who cannot get up', setting: 'A 16-year-old boy wakes unable to lift his arms or legs after a large takeaway meal and a long football match the day before. He is fully alert, breathing normally, with no pain or sensory loss. Heart rate 108, blood pressure 128/70, a fine tremor and a slight stare.',
    steps: [
      {
        prompt: 'The chemistry comes back. What is going on?',
        data: data([['Potassium', '1.9 mEq/L', 'low'], ['Magnesium', '0.82 mmol/L'], ['Bicarbonate', '24 mmol/L'], ['Phosphate', '0.6 mmol/L', 'low'], ['ECG', 'flat T waves, U waves in V2-V3']]),
        choices: [
          { text: 'Potassium shifted into cells, not lost: a periodic paralysis, and the tremor and stare suggest a thyrotoxic trigger', correct: true, feedback: 'Right. A carbohydrate load and exercise with a low phosphate alongside and a normal bicarbonate point to a shift, and thyrotoxic periodic paralysis is the version that presents in this age group.' },
          { text: 'A large renal potassium loss needing 200 mmol of replacement', feedback: 'Nothing in the story explains losses, and the low phosphate beside the low potassium is the fingerprint of a shift.' },
          { text: 'Guillain-Barre syndrome', feedback: 'A normal sensory examination with this potassium and a U wave on the ECG makes the electrolyte the answer.' },
          { text: 'Vomiting-related hypokalaemia with alkalosis', feedback: 'The bicarbonate is 24. There is no alkalosis and no history of vomiting.' },
        ],
      },
      {
        prompt: 'How should the potassium be replaced?',
        data: data([['Weight', '62 kg'], ['Potassium', '1.9 mEq/L', 'low'], ['Urine output', 'normal'], ['Monitor', 'sinus tachycardia 108']]),
        choices: [
          { text: 'Small doses with repeat levels', correct: true, feedback: 'Exactly. Replacement here is to prevent arrhythmia, not to fill a deficit that does not exist, and over-replacement produces a rebound hyperkalaemia.' },
          { text: '60 mmol in an hour peripherally', feedback: 'Far above the 10 to 20 mmol/h limit, and at 40 mmol/L a peripheral line cannot carry that in an hour.' },
          { text: 'Oral potassium 100 mmol as one dose', feedback: 'Large single oral doses are unsafe and would load a patient who has lost nothing.' },
          { text: 'No replacement at all; treat the thyroid alone', feedback: 'At 1.9 with U waves on the ECG he needs careful replacement while the trigger is treated.' },
        ],
      },
      {
        prompt: 'Two hours later he can lift his arms. The level is 3.4 and rising. What next?',
        data: data([['Potassium', '3.4 mEq/L'], ['Power', 'improving'], ['Free T4', 'pending'], ['Heart rate', '104', 'high']]),
        choices: [
          { text: 'Stop replacing, watch for rebound, test thyroid', correct: true, feedback: 'Right: the shift is reversing, so further potassium would push him high, and the treatable cause is the thyroid.' },
          { text: 'Continue the infusion to reach 4.5', feedback: 'That is how a rebound hyperkalaemia gets created in periodic paralysis.' },
          { text: 'Discharge now that he can move', feedback: 'He needs the rebound watched and the cause pursued; attacks recur without treatment.' },
          { text: 'Start a potassium supplement twice daily at home', feedback: 'Supplements do not prevent attacks of a shift disorder and risk a high level between them.' },
        ],
      },
      {
        prompt: 'His mother asks whether this will happen again.',
        choices: [
          { text: 'Explain that attacks follow carbohydrate loads, exercise and rest, and that treating the thyroid is what stops them, with a beta blocker often used meanwhile', correct: true, feedback: 'That is the honest answer: the paralysis is a symptom of the thyroid, and attacks fall away once it is controlled.' },
          { text: 'Tell her he must take potassium every day for life', feedback: 'Daily supplements do not prevent a shift and risk hyperkalaemia between attacks.' },
          { text: 'Say the cause cannot be found', feedback: 'The tremor, the stare and the tachycardia point straight at a treatable cause.' },
          { text: 'Advise a high-potassium diet instead of investigation', feedback: 'Diet does not address the shift, and the thyroid still needs testing.' },
        ],
      },
    ],
    takeaway: 'A very low potassium with a low phosphate, a normal bicarbonate and a trigger meal is a shift: replace gently, watch for rebound, and chase the thyroid.', src: ['mt-afp15k', 'mt-rchhypok'],
  },
];

/* ═════════════════ 4. Sodium and the acid gap ═════════════════ */

const naTopic: Topic = {
  id: 'sodium-gap', name: 'Sodium and the acid gap', short: 'Na and gap', pillar: 'metabolic', hue: 205, icon: 'Waves',
  oneLiner: 'Symptoms set the urgency, the rise per day sets the ceiling, and the gap tells you which acid you are dealing with.',
  bigIdeas: [
    'In severe symptoms the aim is a 4 to 6 mEq/L rise, not a normal sodium: a fitting patient needs boluses, not a calculation.',
    'The ceiling for the day matters more than the rate in any hour, and the old rule of 0.5 mEq/L an hour has been overtaken by the daily limits.',
    'What raises the sodium at hour six is usually the kidney, not your fluid: a urine output over 100 mL/h is the overcorrection warning.',
    'Overcorrection is undone with free water and desmopressin, and that is a real treatment, not an admission of failure.',
    'Hypernatraemia is a water problem: work out the deficit, give it back over 48 hours, and in infants never faster than 0.5 mEq/L an hour.',
    'Read every gas in the same order and the mixed disorders fall out: gap, albumin, delta, Winter, osmolal gap.',
  ],
  tools: ['sodium-run', 'gap-solver', 'free-water'],
  facts: [
    F('The words', '- **Hyponatraemia**: sodium under 135 mEq/L; mild 130 to 134, moderate 125 to 129, severe under 125. **Acute** means within 48 hours, **chronic** 48 hours or longer or unknown, and unknown is treated as chronic.\n- **Osmotic demyelination**: the brain injury of correcting a chronic low sodium too fast, appearing 2 to 6 days later.\n- **Effective arterial volume**: why a patient with heart failure or cirrhosis retains water while looking overloaded.\n- **Anion gap**: sodium minus chloride minus bicarbonate, the unmeasured anions.\n- **Delta ratio**: how much the gap rose against how much the bicarbonate fell.\n- **Osmolal gap**: measured osmolality minus calculated, the space where an unmeasured small molecule hides.', ['afpna', 'sumi', 'gapaj', 'osm']),
    F('Who gets treated urgently', 'Symptoms, not the number, set the urgency. Seizures, coma, vomiting with a headache or new confusion are severe symptoms and need 3% saline at once, whatever the duration.\n- Adults: up to three 100 mL boluses 10 minutes apart, or 150 mL every 20 minutes; the aim is a 4 to 6 mEq/L rise and the relief of symptoms.\n- Children: 3 mL/kg (1.5 mmol/kg) over 30 minutes aiming for a 6 mEq/L rise, repeated once if still symptomatic with a sodium under 125. Stop at symptom relief, a total rise of 10, or a sodium of 130.\n- Check the sodium after each bolus. 3% saline carries 513 mEq/L of sodium, so 100 mL is about 51 mEq.', ['afpna', 'qldna', 'sumi']),
    F('The ceiling for the day', '- No demyelination risk factors: no more than 12 mEq/L in 24 hours and 18 in 48.\n- With risk factors: no more than 8 in 24 hours, aiming for 6.\n- **High risk**: sodium 105 or below, low potassium, malnutrition, alcohol use disorder, advanced liver disease.\n- The SALSA trial found 2 mL/kg boluses matched a slow infusion and needed less re-lowering for overcorrection (41.4% against 57.1%), so boluses are not the reckless option.\n- Overcorrection happens in 17 to 41% of severe cases depending on the definition used, while demyelination appears in 0.05 to 0.5%.', ['afpna', 'sumi'], { varies: true }),
    F('What the newest evidence says, and does not say', 'A 2025 meta-analysis of 16 cohorts and 11,811 adults with severe hyponatraemia found that correcting faster than 8 to 10 mEq/L a day was associated with **lower** in-hospital mortality (odds ratio 0.67, 95% CI 0.55 to 0.82, about 32 fewer deaths per 1000) and lower 30-day mortality (relative risk 0.55, 0.45 to 0.67), with no significant increase in demyelination. These are observational data in which the sickest patients are corrected slowly, so the guideline ceilings still stand; what has changed is that excessive caution is no longer assumed to be free.', ['ayus', 'sumi'], { updated: 'Updated 2026' }),
    F('Rescuing an overcorrection', 'When the rise has passed the ceiling, lower the sodium again. Desmopressin 2 mcg by vein or under the skin every 6 to 8 hours stops the water loss, and 5% dextrose replaces free water at 3 mL/kg/h (the US panel) or 10 mL/kg/h (the European guideline). Use Adrogue-Madias to pick the volume, since each litre of dextrose moves the sodium by roughly minus the sodium divided by body water plus one. The warning sign is urine: once the cause is corrected the kidney dumps water, and above 100 mL/h of urine the sodium should be checked every 2 hours.', ['sumi', 'afpna'], { varies: true }),
    F('Why the formula under-reads in infants', 'An infant fed on over-diluted formula, or given water to settle them, develops a low sodium with a seizure and no dehydration. Their intake is all free water and their kidney cannot dilute urine below about 50 mOsm/kg, so the sodium falls in hours: this is acute, and it is treated with 3% saline without the chronic ceilings. Ask how the formula is made up, in scoops and in water, and ask about bottled water used for feeds. The same physiology makes a child\u2019s brain the one that fits earliest.', ['qldna', 'afpna']),
    F('Hypernatraemia is always a water story', '- Sodium above 145 mEq/L. Free water deficit = total body water x (sodium/140 - 1), with total body water 0.6 x weight in men and children, 0.5 in women and older men, 0.45 in older women.\n- Replace it over 48 hours on top of maintenance and ongoing losses.\n- Adults: about 12 mEq/L a day; acute symptomatic hypernatraemia may be corrected 1 to 2 mEq/L an hour for the first 6 to 8 hours. Correcting slower than 0.25 mEq/L an hour is itself associated with higher mortality.\n- Children: maximum 0.5 mEq/L an hour, 10 to 12 a day; mild 146 to 149, moderate 150 to 169, severe 170 or above, which is corrected over several days with intensive care advice.', ['afpna', 'hyperna', 'rchhypernat'], { varies: true }),
    F('The thirsty and the polyuric', 'A patient who is awake, has free water and still has a sodium of 165 either cannot drink or cannot concentrate urine. Paired serum and urine osmolality separates them: a urine osmolality under 300 mOsm/kg with polyuria means vasopressin is missing or not working, and a rise of 50% or more after desmopressin points to the central form. Urine more concentrated than serum means the kidney is doing its job and the water is going elsewhere: gut, skin, or a feed with too much salt. Treatment does not wait for the result.', ['hyperna', 'rchhypernat']),
    F('The anion gap, read properly', 'Gap = sodium - chloride - bicarbonate. With modern ion-selective analysers the reference range is 3 to 9 mEq/L, not the 8 to 16 most of us were taught, so a gap of 14 is already wide.\n- **Correct for albumin**: add 2.5 mEq/L for every 1 g/dL that albumin sits below 4. A gap of 11 at an albumin of 2.0 is really 16.\n- High-gap causes: ketoacidosis, lactate, kidney failure, toxic alcohols, salicylate, rhabdomyolysis.\n- Normal-gap causes: diarrhoea, a fistula or ileostomy, renal tubular acidosis types 1, 2 and 4, acetazolamide, and a lot of 0.9% saline.', ['gapaj', 'msdacid'], { updated: 'Updated 2025' }),
    F('Delta, Winter and the second disorder', '- **Delta ratio** = (corrected gap - 12)/(24 - bicarbonate). Under 0.4 a normal-gap acidosis dominates; 0.4 to 0.8 both kinds together; 0.8 to 2.0 a pure high-gap acidosis; over 2.0 a metabolic alkalosis as well, or a high starting bicarbonate from chronic CO2 retention.\n- **Winter**: expected pCO2 = 1.5 x bicarbonate + 8, plus or minus 2. Higher means an added respiratory acidosis and a patient who is tiring; lower means an added respiratory alkalosis (salicylate, sepsis, pain, pregnancy).\n- A normal pH with abnormal numbers is two disorders cancelling out, which is the commonest way a sick patient is called well.', ['delta', 'winter'], { varies: true }),
    F('The osmolal gap', 'Calculated osmolality = 2 x sodium + urea nitrogen/2.8 + glucose/18, adding ethanol/3.7 when it is measured. The gap is measured minus calculated: many laboratories accept up to 10, some sources up to 20. A wide gap with a high anion gap acidosis means an unmeasured small molecule and needs the poison centre now ([[poisoning]]). A **normal** osmolal gap never excludes it, because by the time the acid appears the parent alcohol may already have been metabolised. Ask for a true measured osmolality by freezing point depression, not a calculated one.', ['osm', 'msdacid'], { varies: true }),
    F('When bicarbonate is given at all', 'Bicarbonate in a high-gap acidosis is contested. It may be considered below a pH of 7.00, aiming for 7.10 or above, and it is standard in a normal-gap acidosis where the bicarbonate is genuinely being lost. In DKA it is not used unless the pH is under 7.0, and in children only for life-threatening hyperkalaemia or failing contractility. It lowers potassium, raises sodium, shifts the oxygen curve and makes intracellular acidosis worse, so it buys time at a cost.', ['msdacid', 'ada24', 'ispad'], { varies: true }),
  ],
  traps: [
    'Aiming for a normal sodium in a patient who has stopped fitting: the target was 4 to 6 mEq/L.',
    'Measuring the sodium once a day while the urine runs at 300 mL/h.',
    'Treating a sodium of 128 in DKA, which is dilution by glucose, with hypertonic saline.',
    'Using 0.5 mEq/L an hour as the only rule and losing sight of the daily ceiling.',
    'Correcting an infant\u2019s hypernatraemia at adult speed.',
    'Reading the anion gap against the old 8 to 16 range and calling a gap of 14 normal.',
    'Excluding a toxic alcohol because the osmolal gap is normal.',
  ],
};
const naQ: Question[] = [
  Q('sodium-gap', 1, 'A 71-year-old on a thiazide has a generalised seizure. Sodium 108 mEq/L, and she is still drowsy afterwards. What is the immediate treatment?', ['3% saline 100 mL boluses, aiming for a 4 to 6 mEq/L rise', '0.9% saline at 250 mL/h', 'Fluid restriction to 800 mL a day with twice-daily sodium levels', 'Tolvaptan 15 mg', 'Furosemide with 0.9% saline'], 0, 'Severe symptoms call for boluses of hypertonic saline with symptom relief and a 4 to 6 mEq/L rise as the target. Isotonic saline raises the sodium far too slowly and can lower it further in a patient who cannot excrete water. Fluid restriction and tolvaptan are treatments for later, and tolvaptan risks an uncontrolled rise; diuretics do not treat a seizure.', ['afpna', 'sumi']),
  Q('sodium-gap', 2, 'A man with alcohol use disorder presents with a sodium of 104 and a potassium of 2.9. Six hours after treatment started his sodium is 116 and his urine is 350 mL/h. What should happen?', ['Continue the 3% saline infusion to reach 125', 'Change to 0.9% saline and recheck in the morning', '5% dextrose with desmopressin 2 mcg to lower the sodium', 'Restrict fluids and observe', 'Nothing: a 12 mEq/L rise in 6 hours is acceptable in everyone'], 2, 'With a sodium of 104, low potassium and alcohol use disorder, his 24 hour ceiling is 8 mEq/L; a 12 mEq/L rise in 6 hours with a brisk diuresis is an overcorrection that gets actively reversed. Continuing hypertonic saline or waiting until morning allows demyelination to be set up, and fluid restriction does not stop a kidney already excreting free water.', ['sumi', 'afpna']),
  Q('sodium-gap', 3, 'A 5-month-old has a seizure. Sodium 118 mEq/L. His mother has been adding extra water to his formula to make it last. Which statement is correct?', ['This is chronic hyponatraemia and must be corrected at under 8 mEq/L a day', 'Acute water intoxication: 3% saline 3 mL/kg over 30 minutes', 'Correct it with 0.9% saline and feeds', 'Give desmopressin to stop the water loss', 'Restrict feeds and recheck in 4 hours'], 1, 'An infant drinking dilute formula drops the sodium within hours, so this is acute and the chronic ceilings do not apply; the paediatric bolus is 3 mL/kg of 3% saline over 30 minutes. Isotonic saline will not stop the seizure, desmopressin would make matters worse by retaining water, and watching a fitting infant for four hours is not treatment.', ['qldna', 'afpna']),
  Q('sodium-gap', 4, 'A 70 kg man has a sodium of 162 after four days of fever and poor intake in a care home. What is his free water deficit and how fast should it go back?', ['About 6.6 L, given over 6 hours', 'About 2 L, replaced over 24 hours', 'No deficit: he needs 0.9% saline only', 'About 6.6 L over 48 hours', 'About 6.6 L, replaced with 3% saline'], 3, 'Total body water is 0.6 x 70 = 42 L and the deficit is 42 x (162/140 - 1) = 6.6 L, given over 48 hours with a fall of no more than about 12 mEq/L a day. Replacing it in 6 hours risks cerebral oedema, 2 L underestimates it by two thirds, and hypertonic saline would raise the sodium he already has too much of.', ['afpna', 'hyperna']),
  Q('sodium-gap', 5, 'Sodium 138, chloride 104, bicarbonate 12, albumin 2.4 g/dL, pCO2 26, pH 7.21, lactate 8.6. How should this gas be read?', ['Normal-gap acidosis with appropriate compensation', 'High-gap acidosis with an added respiratory acidosis', 'High-gap acidosis once albumin is corrected', 'Pure respiratory alkalosis', 'Metabolic alkalosis with respiratory compensation'], 2, 'The raw gap of 22 becomes 26 once 4 is added for an albumin of 2.4, and Winter predicts a pCO2 of 24 to 28, which is what the patient has: one disorder, appropriately compensated. Calling it normal-gap misses the lactate entirely, and there is no second respiratory disorder because the measured pCO2 lands inside the expected range.', ['gapaj', 'winter']),
  Q('sodium-gap', 6, 'A patient with a high-gap acidosis has a measured osmolality of 344 with sodium 140, glucose 104 and urea nitrogen 14. What does this mean?', ['An osmolal gap of about 53: an unmeasured small molecule', 'Nothing of concern: the osmolal gap is within normal limits', 'The sodium result must be wrong', 'It confirms ketoacidosis', 'It indicates hyperosmolar hyperglycaemic state'], 0, 'Calculated osmolality is 280 + 5.8 + 5 = 291, leaving a gap of about 53, far beyond the 10 to 20 most laboratories accept, and with a gap acidosis that needs the poison centre now. Ketoacidosis and HHS raise the calculated osmolality, so neither leaves a gap of this size, and a sodium that fits the other results is not the error.', ['osm', 'msdacid']),
];
const naFc = C('sodium-gap', [
  ['Hyponatraemia bands', 'Under 135; mild 130 to 134, moderate 125 to 129, severe under 125. Acute is within 48 hours.'],
  ['3% saline, adult', 'Up to three 100 mL boluses 10 minutes apart, or 150 mL every 20 minutes, aiming for a 4 to 6 mEq/L rise. It carries 513 mEq/L.'],
  ['3% saline, child', '3 mL/kg (1.5 mmol/kg) over 30 minutes aiming for a 6 mEq/L rise; stop at relief, a 10 rise, or a sodium of 130.'],
  ['Daily ceiling', '12 mEq/L in 24 hours and 18 in 48, or 8 in 24 hours with demyelination risk factors.'],
  ['High demyelination risk', 'Sodium 105 or below, low potassium, malnutrition, alcohol use disorder, advanced liver disease.'],
  ['Overcorrection rescue', 'Desmopressin 2 mcg every 6 to 8 hours with 5% dextrose at 3 mL/kg/h (European guideline 10 mL/kg/h).'],
  ['Free water deficit', 'Total body water x (sodium/140 - 1); 0.6 x weight in men and children, 0.5 in women, 0.45 in older women.'],
  ['Anion gap', 'Sodium - chloride - bicarbonate; reference 3 to 9 with modern analysers; add 2.5 per 1 g/dL of albumin below 4.'],
  ['Winter and the osmolal gap', 'Expected pCO2 = 1.5 x bicarbonate + 8 +/- 2. Calculated osmolality = 2Na + urea nitrogen/2.8 + glucose/18.'],
]);
const naCases: CaseFile[] = [
  {
    id: 'case-sodium-gap-1', topic: 'sodium-gap', title: 'A seizure on a thiazide', setting: 'A 71-year-old woman has a witnessed generalised seizure in a supermarket. She takes indapamide and sertraline. On arrival she is drowsy, afebrile, with a normal blood pressure and no focal signs.',
    steps: [
      {
        prompt: 'The sodium is back. What is the first treatment?',
        data: data([['Sodium', '108 mEq/L', 'low'], ['Potassium', '3.1 mEq/L', 'low'], ['Serum osmolality', '228 mOsm/kg', 'low'], ['Urine osmolality', '480 mOsm/kg', 'high'], ['Urine sodium', '52 mEq/L', 'high']]),
        choices: [
          { text: '3% saline 100 mL over 10 minutes, repeated to a 4 to 6 mEq/L rise or relief of symptoms', correct: true, feedback: 'Right. A seizure is a severe symptom, and the target is the rise that stops it, not a normal sodium.' },
          { text: '0.9% saline at 250 mL/h', feedback: 'Too slow for a fitting patient, and in a kidney that cannot excrete water isotonic saline can lower the sodium further.' },
          { text: 'Fluid restriction and a repeat level in 6 hours', feedback: 'Correct eventually, useless now.' },
          { text: 'Phenytoin and admission to a neurology bed', feedback: 'The seizure is metabolic; an anticonvulsant without sodium correction will not stop it.' },
        ],
      },
      {
        prompt: 'After two boluses the sodium is 113 and she is awake. What is her ceiling for the day?',
        data: data([['Sodium', '113 mEq/L', 'low'], ['Potassium', '3.1 mEq/L', 'low'], ['Alcohol', 'none'], ['Nutrition', 'well nourished'], ['Liver', 'normal']]),
        choices: [
          { text: '8 mEq/L: the low potassium is a risk factor', correct: true, feedback: 'Yes. Low potassium counts as a risk factor beside a sodium of 105 or below, malnutrition, alcohol use disorder and liver disease, so the lower ceiling applies.' },
          { text: '12 mEq/L in 24 hours, because she has no risk factors at all', feedback: 'The potassium of 3.1 is itself a risk factor.' },
          { text: '18 mEq/L in 24 hours', feedback: 'That is the 48 hour figure for a patient with no risk factors.' },
          { text: 'No ceiling, since her sodium was acute', feedback: 'There is nothing to suggest it fell within 48 hours; a thiazide usually does this over weeks, and unknown duration is treated as chronic.' },
        ],
      },
      {
        prompt: 'At hour 7 the sodium is 121 and the urine has run at 300 mL/h for two hours.',
        data: data([['Sodium', '121 mEq/L (up 13)', 'high'], ['Urine output', '300 mL/h', 'high'], ['Weight', '58 kg'], ['Symptoms', 'none']]),
        choices: [
          { text: 'Desmopressin 2 mcg with 5% dextrose', correct: true, feedback: 'Right. The kidney took over once the thiazide stopped working; re-lowering is a real treatment, not an admission of failure.' },
          { text: 'Accept it: she feels well', feedback: 'Demyelination appears 2 to 6 days later, when she will no longer feel well.' },
          { text: 'Stop all fluids and recheck in the morning', feedback: 'Stopping fluid does nothing about a kidney excreting 300 mL of water an hour.' },
          { text: 'Give 0.9% saline to replace the urine', feedback: 'Replacing free water losses with saline keeps the sodium climbing.' },
        ],
      },
      {
        prompt: 'By day two the sodium is 124 and stable. She asks why it happened.',
        choices: [
          { text: 'Explain that the thiazide and the antidepressant each cause water retention, and that the drugs will be reviewed before discharge', correct: true, feedback: 'Correct, and the drug review is the part that prevents the next admission.' },
          { text: 'Tell her she drank too much water', feedback: 'Her urine osmolality of 480 with a urine sodium of 52 points to retention, not simple over-drinking.' },
          { text: 'Say the cause cannot be identified', feedback: 'The drug history and the urine chemistry give the answer.' },
          { text: 'Advise salt tablets and no drug changes', feedback: 'That treats the number while leaving the two drugs that caused it.' },
        ],
      },
    ],
    takeaway: 'Treat the symptom with boluses, set the ceiling from the risk factors, and watch the urine: that is where the overcorrection comes from.', src: ['mt-afpna', 'mt-sumi', 'mt-ayus'],
  },
  {
    id: 'case-sodium-gap-2', topic: 'sodium-gap', title: 'The bottle that was stretched', setting: 'A 5-month-old boy, 7 kg, has a 2 minute generalised seizure at home and arrives sleepy and afebrile. He is well grown, well perfused, with no rash or injury. His mother says the formula tin has been made to last the fortnight.',
    steps: [
      {
        prompt: 'Point of care results are back. What is the diagnosis and the first drug?',
        data: data([['Sodium', '118 mEq/L', 'low'], ['Glucose', '74 mg/dL'], ['Potassium', '4.2 mEq/L'], ['Temperature', '36.8 C'], ['Perfusion', 'normal, refill 2 s']]),
        choices: [
          { text: 'Acute water intoxication: 3% saline 21 mL over 30 minutes', correct: true, feedback: 'Right. Over-dilute formula drops the sodium within hours, so this is acute and gets treated with hypertonic saline aiming for a 6 mEq/L rise.' },
          { text: 'Chronic hyponatraemia: correct by no more than 8 mEq/L a day', feedback: 'A sodium that fell in hours does not carry the chronic risk, and a fitting infant cannot wait.' },
          { text: '0.9% saline 20 mL/kg bolus', feedback: 'He is not dehydrated, and isotonic fluid will not raise the sodium fast enough to stop a seizure.' },
          { text: 'A benzodiazepine alone and observation', feedback: 'The seizure has stopped; the sodium is what will bring the next one.' },
        ],
      },
      {
        prompt: 'The sodium after the bolus is 124 and he is awake and feeding. What now?',
        data: data([['Sodium', '124 mEq/L (up 6)'], ['Behaviour', 'awake, feeding'], ['Urine', 'passed a large wet nappy']]),
        choices: [
          { text: 'Stop the hypertonic saline, feed normally', correct: true, feedback: 'Exactly: symptoms have gone, so the hypertonic saline stops, and the remaining limit for the first 24 hours is a total rise of 10 mEq/L.' },
          { text: 'A second 3 mL/kg bolus to reach 130', feedback: 'The repeat bolus is for a child still symptomatic with a sodium under 125, and he is neither.' },
          { text: 'Fluid restriction with no feeds for 12 hours', feedback: 'He needs normal feeds; starving him adds a glucose problem to a sodium problem.' },
          { text: 'Start a 3% saline infusion overnight', feedback: 'An infusion is for symptoms that do not resolve, and his have.' },
        ],
      },
      {
        prompt: 'What has to be sorted out before he goes home?',
        choices: [
          { text: 'Watch how the formula is actually made up, scoop by scoop, arrange food support and health visitor follow-up, and check the other children at home', correct: true, feedback: 'Right. The medical problem is solved in an hour; the reason the tin had to last the fortnight is what sends him back.' },
          { text: 'Written advice on formula dilution handed over at discharge', feedback: 'A leaflet does not address a household running out of formula, and does not confirm what is being mixed.' },
          { text: 'Nothing: the sodium is normal', feedback: 'The sodium is normal because of what you did, not because the cause has changed.' },
          { text: 'Switch him to cow\u2019s milk to save money', feedback: 'Not appropriate at 5 months and it swaps one nutritional problem for another.' },
        ],
      },
      {
        prompt: 'The nurse asks why a baby fits at 118 when adults walk around at 118.',
        choices: [
          { text: 'Because the fall was fast: the brain has had no time to export solute, so the water goes into brain cells', correct: true, feedback: 'That is it. Speed, not the number, decides the symptoms, which is also why a fast fall can be corrected fast.' },
          { text: 'Because infants have a smaller total body water fraction', feedback: 'The opposite: infants have a larger water fraction, and the point here is the speed of the change.' },
          { text: 'Because the seizure threshold is lower at every sodium level', feedback: 'Children do fit more readily, but the explanation for this presentation is the rate of fall.' },
          { text: 'Because formula contains no electrolytes at all', feedback: 'Formula contains electrolytes; the problem is that it was diluted with free water.' },
        ],
      },
    ],
    takeaway: 'Ask how the formula is made up. A fast fall gets fast correction, and the social cause is the one that prevents the next seizure.', src: ['mt-qldna', 'mt-afpna'],
  },
];

export const DOMAIN: Domain = {
  sources,
  topics: [dkaTopic, gluTopic, kTopic, naTopic],
  questions: [...dkaQ, ...gluQ, ...kQ, ...naQ],
  flashcards: [...dkaFc, ...gluFc, ...kFc, ...naFc],
  cases: [...dkaCases, ...gluCases, ...kCases, ...naCases],
  notConfirmed: [
    'The HHS diagnostic thresholds were read from a 2025 journal review that reproduces the 2024 consensus tables, because the figures in the open consensus article itself are images.',
    'ISPAD 2022 gives the insulin-hold threshold for a low potassium as under 3.0 mmol/L in its summary and under 3.5 mmol/L in its treatment section; both appear in the document and the adult consensus uses 3.5.',
    'The subcutaneous insulin protocol for mild and moderate DKA is quoted from the 2024 consensus doses; the SQuID trial numbers on length of stay and intensive care use were not read, because the lookup that would have confirmed them was stopped.',
    'The osmolal gap has no agreed cutoff: 10 and 20 are both in current use, and no sensitivity or specificity for the gap in toxic alcohol poisoning was confirmed in a primary source here.',
    'Several adult doses (thyroid storm, myxedema coma, adrenal crisis) come from guideline tables and a review chapter rather than a drug label, and the two thyroid storm regimens differ in their propylthiouracil loading dose.',
    'The paediatric hydrocortisone doses by age are from a hospital guideline; the Endocrine Society table gives the surface-area dose (50 to 100 mg/m2) instead, and the two do not always agree exactly.',
    'The Levine study of calcium in digoxin toxicity was read through a teaching summary of the paper, not the full text, and it is retrospective with only 23 exposed patients.',
    'Onset, peak and duration figures for the hyperkalaemia drugs come from a 2015 review table; the 2026 UK guideline states the doses but its kinetic tables were not readable in the fetched text.',
    'The UK guideline uses mmol/L for glucose; the conversions to mg/dL in this domain (126 mg/dL for 7.0 mmol/L) are arithmetic, not quoted.',
    'Children with HHS, periodic paralysis and rhabdomyolysis are each covered in a line or two only, from secondary sources; none has a primary paediatric trial behind the numbers here.',
  ],
};
