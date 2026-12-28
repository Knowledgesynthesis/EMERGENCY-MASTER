import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Environment: heat and cold, water and altitude, venom, smoke and current. Every number is checked in emergency-work/verified-ev.md.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `ev-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `ev-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `ev-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('wmsheat', 'American Family Physician. Prevention and treatment of heat illness: guidelines from the Wilderness Medical Society', 2025, 'https://www.aafp.org/pubs/afp/issues/2025/1200/practice-guidelines-heat-illness.html', 'summary of the 2024 guideline'),
  S('acsm', 'Roberts WO and others. ACSM expert consensus statement on exertional heat illness. Curr Sports Med Rep 2023', 2023, 'https://khsaa.org/common_documents/Sports%20Medicine/EHIPositionStatement//B-ACSM%20EHI%20Consensus%20Statement%202023.pdf'),
  S('heatmerck', 'Merck Manual Professional. Heatstroke', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/heat-illness/heatstroke'),
  S('hotcar', 'NHTSA. National Heatstroke Prevention Day: children in hot cars', 2026, 'https://www.nhtsa.gov/press-releases/nhtsa-marks-may-1-national-heatstroke-prevention-day'),
  S('wmscold', 'American Family Physician. Accidental hypothermia: guidelines from the Wilderness Medical Society', 2020, 'https://www.aafp.org/pubs/afp/issues/2020/1101/p571.html', 'summary of the 2019 guideline'),
  S('rcuk', 'Resuscitation Council UK. Special circumstances guidelines', 2025, 'https://www.resus.org.uk/print/pdf/node/36442'),
  S('paal', 'Paal P and others. Accidental hypothermia: 2021 update. Int J Environ Res Public Health 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8797003'),
  S('hope', 'Pasquier M and others. The HOPE score for hypothermic cardiac arrest. Resuscitation 2018', 2018, 'https://doi.org/10.1016/j.resuscitation.2018.02.026', 'abstract only'),
  S('hopeq', 'Hypothermic arrest and the HOPE equation (PMC8622062)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8622062/'),
  S('rewarm', 'McCullough L, Arora S. Diagnosis and treatment of hypothermia. Am Fam Physician 2004', 2004, 'https://www.aafp.org/pubs/afp/issues/2004/1215/p2325.html'),
  S('coldmerck', 'Merck Manual Professional. Hypothermia', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/cold-injury/hypothermia'),
  S('frost', 'McIntosh SE and others. WMS clinical practice guidelines: frostbite, 2024 update. Wilderness Environ Med 2024', 2024, 'https://journals.sagepub.com/doi/10.1177/10806032231222359'),
  S('ilo', 'FDA approves first medication to treat severe frostbite (iloprost)', 2024, 'https://www.fda.gov/news-events/press-announcements/fda-approves-first-medication-treat-severe-frostbite'),
  S('jts', 'Joint Trauma System. Drowning management clinical practice guideline', 2025, 'https://jts.health.mil/assets/docs/cpgs/Drowning_Management_17_Mar_2025_ID64_v1.1.pdf', 'US military guideline'),
  S('aha', 'American Heart Association 2025 guidelines, part 10: Special circumstances of resuscitation', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation', 'drowning, electrocution and gas embolism sections read'),
  S('wmsdrown', 'Wilderness Medical Society. Drowning guideline 2024, summary', 2024, 'https://wms.imiscloud.com/magazine/1503/2024-Drowning-Summary/default.aspx', 'summary by the society'),
  S('shenoi', 'Shenoi RP and others. The pediatric submersion score. Acad Emerg Med 2017', 2017, 'https://doi.org/10.1111/acem.13278', 'abstract only'),
  S('cdcdrown', 'CDC. Preventing drowning', 2025, 'https://www.cdc.gov/drowning/prevention/index.html'),
  S('afpdrown', 'American Family Physician. Prevention and treatment of drowning', 2016, 'https://www.aafp.org/pubs/afp/issues/2016/0401/p576.html'),
  S('dive', 'CDC Yellow Book. Scuba diving: decompression illness and other dive-related injuries', 2026, 'https://cdc.gov/yellow-book/hcp/environmental-hazards-risks/scuba-diving-decompression-illness-and-other-dive-related-injuries.html'),
  S('dcs', 'Merck Manual Professional. Decompression sickness', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/injury-during-diving-or-work-in-compressed-air/decompression-sickness'),
  S('agetab', 'Merck Manual Professional. Gas embolism and decompression sickness compared', 2025, 'https://merckmanuals.com/professional/multimedia/table/comparison-of-gas-embolism-and-decompression-sickness'),
  S('dan', 'Divers Alert Network. Guidelines for flying after diving', 2025, 'https://dan.org/health-medicine/health-resource/health-safety-guidelines/guidelines-for-flying-after-diving/'),
  S('alt', 'CDC Yellow Book. High-altitude travel and altitude illness', 2026, 'https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/high-altitude-travel-and-altitude-illness.html'),
  S('altafp', 'American Family Physician. Acute altitude illness: guidelines from the Wilderness Medical Society', 2020, 'https://www.aafp.org/pubs/afp/issues/2020/0415/p505.html', 'summary of the 2019 guideline'),
  S('altmsd', 'MSD Manual Professional. Acute altitude illness', 2025, 'https://www.msdmanuals.com/professional/injuries-poisoning/altitude-illness/acute-altitude-illness'),
  S('uta', 'Lavonas EJ and others. Unified treatment algorithm for crotaline snakebite. BMC Emerg Med 2011', 2011, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3042971/'),
  S('crofab', 'CroFab (Crotalidae polyvalent immune Fab) drug information. University of North Carolina', 2025, 'https://www.med.unc.edu/pediatrics/cccp/wp-content/uploads/sites/1156/2025/06/CroFab-LexiComp-Drug-Information.pdf', 'hospital copy of a drug monograph'),
  S('anavip', 'Anavip (Crotalidae immune F(ab’)2) label', 2025, 'https://drugs.com/pro/anavip.html'),
  S('corallbl', 'North American coral snake antivenin label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6d0f94b4-82ca-37c7-edb0-4f0702cf6c8d'),
  S('corallot', 'Pfizer. Coral snake antivenin, lot CL6814: use date extended', 2026, 'https://www.pfizerhospitalus.com/sites/default/files/news_announcements/Antivenin%20Extension%20Customer%20Letter%2007-2026.pdf'),
  S('coral', 'Coral snake bites: antivenin at once or wait and see (PMC12815500)', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12815500'),
  S('ufsnake', 'University of Florida IFAS. Recognizing Florida’s venomous snakes', 2025, 'https://ask.ifas.ufl.edu/publication/UW229'),
  S('widow', 'Black widow spider antivenin label', 2025, 'https://www.drugs.com/pro/antivenin-black-widow-spider.html'),
  S('spider', 'Merck Manual Professional. Spider bites', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/bites-and-stings/spider-bites'),
  S('arthro', 'American Family Physician. Arthropod bites and stings', 2022, 'https://www.aafp.org/link_out?pmid=35977137'),
  S('anascorp', 'Anascorp (Centruroides immune F(ab’)2) label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5cb65048-a30c-48e5-8bc8-897983d08068'),
  S('fireant', 'MSD Manual Professional. Insect stings', 2025, 'https://www.msdmanuals.com/professional/injuries-poisoning/bites-and-stings/insect-stings'),
  S('faid', 'American Heart Association and American Red Cross. 2024 guidelines for first aid', 2024, 'https://cpr.heart.org/en/resuscitation-science/2024-first-aid-guidelines', 'bee sting part read'),
  S('ray', 'Clark RF and others. Stingray envenomation: 119 cases. J Emerg Med 2007', 2007, 'https://doi.org/10.1016/j.jemermed.2007.03.043', 'abstract only'),
  S('jelly', 'American Red Cross Scientific Advisory Council. Jellyfish stings', 2016, 'https://www.redcross.org/content/dam/redcross/Health-Safety-Services/scientific-advisory-council/Scientific%20Advisory%20Council%20SCIENTIFIC%20REVIEW%20-%20Jellyfish%20Stings.pdf'),
  S('lion', 'Aquatic antagonists: lionfish. Cutis', 2018, 'https://www.mdedge.com/content/aquatic-antagonists-lionfish-pterois-volitans-0/page/0/1'),
  S('fish', 'CDC Yellow Book. Food poisoning from marine toxins', 2026, 'https://cdc.gov/yellow-book/hcp/environmental-hazards-risks/food-poisoning-from-marine-toxins.html'),
  S('acepco', 'ACEP clinical policy: acute carbon monoxide poisoning, adults', 2025, 'https://acep.org/siteassets/sites/acep/media/clinical-policies/final-cp-pdfs/carbonmonoxide2-cp.pdf'),
  S('cdcco', 'CDC. Clinical guidance for carbon monoxide poisoning after disasters and severe weather', 2024, 'https://cdc.gov/carbon-monoxide/hcp/clinical-guidance/index.html'),
  S('comerck', 'Merck Manual Professional. Carbon monoxide', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/poisoning/carbon-monoxide-poisoning'),
  S('spco', 'Diagnostic accuracy of finger carbon monoxide meters: meta-analysis. Front Med 2023', 2023, 'https://www.frontiersin.org/journals/medicine/articles/10.3389/fmed.2023.1250845/pdf'),
  S('weaver', 'Weaver LK and others. Hyperbaric oxygen for acute carbon monoxide poisoning. N Engl J Med 2002', 2002, 'https://doi.org/10.1056/NEJMoa013121', 'abstract only'),
  S('smoke', 'Merck Manual Professional. Smoke inhalation', 2025, 'https://merckmanuals.com/professional/injuries-poisoning/burns/smoke-inhalation'),
  S('aba', 'American Burn Association. Guidelines for burn patient referral', 2022, 'https://ameriburn.org/burnreferral'),
  S('elec', 'Merck Manual Professional. Electrical injuries', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/electrical-and-lightning-injuries/electrical-injuries'),
  S('vumc', 'Vanderbilt burn center. Electrical injury protocol, July 2026', 2026, 'https://www.vumc.org/burn/sites/default/files/public_files/Protocols/Electrical-Injury-July-2026.pdf', 'hospital protocol'),
  S('lightning', 'MSD Manual Professional. Lightning injuries', 2025, 'https://www.msdmanuals.com/professional/injuries-poisoning/electrical-and-lightning-injuries/lightning-injuries'),
];

/* ═════════════ 1. heat and cold ═════════════ */
const heat: Topic = {
  id: 'heat-cold', name: 'Heat and cold', short: 'Heat and cold', pillar: 'poison', hue: 20, icon: 'Thermometer',
  oneLiner: 'Hot and confused: into the water now. Cold and still: gentle, long pulse check, warm the core.',
  bigIdeas: [
    'Heat stroke is a hot body plus a sick brain. The minutes above 40 °C do the damage, so cooling starts where the patient lies, before the ambulance leaves.',
    'Water takes heat away far faster than air. A tub, a tarp or a tank beats any drug.',
    'Fever pills do nothing here: the thermostat is not raised, the body is overloaded.',
    'Cold protects the brain and irritates the heart. A stiff, blue, pulseless patient may still walk out.',
    'Below 30 °C the heart ignores most shocks and drugs. Warmth is the treatment.',
    'A child in a parked car heats faster than an adult and cannot open the door.',
  ],
  tools: ['cooling-race', 'cold-heart', 'rewarm-path'],
  facts: [
    F('The heat words', '- **Heat exhaustion**: thirst, weakness, feeling ill, core below 40 °C (104 °F), clear mind.\n- **Heat stroke**: core above 40 °C with a sick brain: confusion, seizure or coma.\n- **Exertional heat stroke**: sudden, in a healthy person working or running.\n- **Classic heat stroke**: builds over 2 to 3 hot days in the old, the ill, the very young.\n- **Core temperature**: the rectal or esophageal reading. Forehead, ear, mouth and armpit all mislead.', ['wmsheat', 'heatmerck', 'acsm']),
    F('Why it kills', 'Heat made or gained beats heat lost. Skin steals blood from the gut, cells start to fail, and clotting switches on. Liver, muscle, kidney and brain follow. How long the patient stays hot decides the outcome, not the peak alone.', ['heatmerck', 'acsm']),
    F('Cool first, move second', 'Aim to be **below 39 °C within 30 minutes**. Strip, get into cold or ice water up to the neck, stir, hold the head up, keep one hand on the pulse. If a tub is on the field, cool there and transport afterwards. A missing thermometer is no reason to wait when a runner is hot and confused.', ['heatmerck', 'acsm', 'wmsheat']),
    F('How fast each method works', 'Degrees Celsius per minute:\n- Cold or ice water tub, stirred: 0.13 to 0.35\n- Tarp folded around patient and ice water: 0.14 to 0.17\n- Ice-water towels, changed often: 0.11 to 0.16\n- Spray and fan: 0.03 to 0.17 (poor in humid Florida air)\n- Ice packs: an extra, never alone\n\nMore than 0.08 is acceptable; more than 0.15 is what you want.', ['acsm']),
    F('When to stop', 'Take the patient out at about 39 °C (102 °F); temperature keeps drifting down. The ACSM text accepts cooling to about 38 °C, or until brain, pulse and pressure are normal. Shivering makes heat: a benzodiazepine can settle it.', ['heatmerck', 'acsm'], { varies: true }),
    F('What not to give', 'No acetaminophen, no ibuprofen, no aspirin, no dantrolene. Give isotonic saline in boluses and look again after each. In a long-distance athlete check sodium first when you can: too much water looks the same. See [[sodium-gap]].', ['heatmerck']),
    F('Labs and the next day', 'Send glucose at once, then electrolytes, kidney and liver tests, creatine kinase, blood count and clotting. Watch for high potassium, low glucose, muscle breakdown, bleeding. Liver and kidney trouble can surface after the temperature is normal: heat stroke goes to intensive care. Return to sport: nothing for at least 7 days, then stepwise over 2 to 4 weeks once labs are normal.', ['heatmerck', 'acsm']),
    F('Children and cars', 'A closed car gains about 20 °F in 10 minutes, and a child warms 3 to 5 times faster than an adult. In 2025, 31 US children died this way, and more than 1,000 since 1998. It can happen on a 60 °F day. Teach: bag or phone on the back seat, car locked at home, day care calls when a child does not arrive.', ['hotcar'], { updated: 'Updated 2026' }),
    F('The cold words', '- **Hypothermia**: core below 35 °C (95 °F).\n- **Mild** 35 to 32: shivers, awake, clumsy.\n- **Moderate** 32 to 28: dull, shivering fades and is gone by 30.\n- **Severe** below 28: still, unconscious.\n- **Afterdrop**: core falls further once cold blood returns from the limbs.\n- **J wave (Osborn)**: a hump where QRS meets ST, common from about 32 °C down.', ['wmscold', 'rewarm', 'coldmerck']),
    F('Cold patient, first moves', 'Lie flat, lift gently, cut off wet clothes, insulate, heat the trunk and not the limbs. Feel for a pulse for up to **1 minute**: it can be slow and faint. Give saline warmed to 40 to 42 °C, 20 mL/kg in a child. Look for the reason: low sugar, stroke, sepsis, alcohol, low thyroid, a hidden fracture. An alert, shivering patient may walk later, eat and drink something sweet.', ['wmscold', 'rcuk', 'coldmerck']),
    F('Arrest in the cold', '- Below 30 °C: hold epinephrine. From 30 to 35 °C give it every 6 to 10 minutes.\n- Shocks: UK guidance allows three below 30 °C and then waits; the Wilderness Society gives one at full power and waits.\n- If a rescue makes constant CPR impossible, at least 5 minutes on and at most 5 minutes off is accepted.\n- Go to a center that can warm the blood outside the body.', ['rcuk', 'wmscold'], { varies: true }),
    F('Who gets the bypass machine', 'Older texts used one potassium value; 12 mmol/L or more was the stop sign. The **HOPE** score now combines age, sex, temperature, potassium, minutes of CPR and whether the patient could not breathe before cooling. In 286 patients it separated survivors better than potassium alone (area under the curve 0.895 against 0.774). At 10% or more, warm on bypass.', ['hope', 'paal', 'coldmerck'], { updated: 'Changed since 2018' }),
    F('Frostbite in one card', 'Warm the core first, then the part in moving water at 37 to 39 °C for about 30 minutes, with strong pain relief. Never thaw if it may freeze again. Ibuprofen 12 mg/kg a day in two doses. Deep injury: call a burn center in the first hours. Iloprost, FDA approved for adults in 2024, starts within 48 hours; clot-dissolving drugs within 24. Derm Master covers the depth and the wound.', ['frost', 'ilo'], { updated: 'Updated 2024' }),
  ],
  traps: [
    'Loading a hot, confused runner into the ambulance with two ice packs and a drip.',
    'Trusting a forehead or armpit reading of 38.5 °C on the field.',
    'Acetaminophen for heat stroke.',
    'A ten-second pulse check at 26 °C, then calling the death.',
    'Epinephrine every 3 minutes at 27 °C.',
    'Rubbing or warming the arms and legs of a severely cold patient.',
  ],
};
const heatQ: Question[] = [
  Q('heat-cold', 1, 'A 17-year-old lineman collapses at August practice in Tampa. He is sweaty, calls you by the wrong name, and his rectal temperature is 41.4 °C. A tub of ice water stands on the sideline and the ambulance has arrived. What comes first?', ['Ambulance now, ice packs to neck and groin', 'Ice water on the field to about 39 °C', 'Two liters of cold saline by vein', 'Rectal acetaminophen, then transport'], 1, 'He has heat stroke: above 40 °C with confusion. Cold water immersion cools at 0.13 to 0.35 °C a minute, so he can be near 39 °C in about 10 to 18 minutes. Ice packs alone are too slow, saline cools little, and acetaminophen does not work because the thermostat is not raised.', ['acsm', 'heatmerck']),
  Q('heat-cold', 2, 'Which finding separates heat stroke from heat exhaustion?', ['Profuse sweating', 'Heart rate of 140', 'Confusion', 'Vomiting'], 2, 'A sick brain (confusion, seizure, coma) with a core above 40 °C defines heat stroke. Sweat proves nothing: most exertional cases are wet. Fast pulse and vomiting occur in both.', ['wmsheat', 'acsm']),
  Q('heat-cold', 3, 'You cool a 68-year-old with classic heat stroke. The probe now reads 39.0 °C and she shivers. Next?', ['Take her out of the water', 'Keep cooling her to 36.5 °C', 'Add more ice to the water', 'Give dantrolene 2.5 mg/kg'], 0, 'Stop near 39 °C because core temperature keeps falling after cooling ends. Pushing to 36.5 risks hypothermia, and more ice brings more shivering. Dantrolene is not recommended in heat stroke.', ['heatmerck']),
  Q('heat-cold', 4, 'A hiker found in a creek is stiff, with a core of 26 °C. The monitor shows ventricular fibrillation. The first shock fails. Which drug plan fits UK guidance?', ['Epinephrine every 3 to 5 minutes', 'Epinephrine every 6 to 10 minutes', 'Double-dose epinephrine once', 'No epinephrine until 30 °C'], 3, 'Below 30 °C drugs pile up and do more harm than good, so epinephrine waits. The 6 to 10 minute interval belongs to 30 to 35 °C. The usual interval returns above 35 °C.', ['rcuk']),
  Q('heat-cold', 5, 'Which patient has the best chance on the bypass machine by the logic of the HOPE score?', ['Buried in an avalanche, potassium 11, 90 min CPR', 'Fell asleep in snow, potassium 4, 40 min CPR', 'Trapped under ice, potassium 9, 60 min CPR', 'Indoor cold, age 88, 32 °C, 100 min CPR'], 1, 'Cooling before the heart stopped, a low potassium and a short time of CPR all raise survival. Avalanche burial and submersion mean the patient ran out of air first, which lowers it. Age and an arrest at 32 °C, which cold alone hardly explains, count against the last one.', ['hope', 'hopeq', 'paal']),
  Q('heat-cold', 6, 'A 3-year-old is carried in from a parked car: 41.8 °C, limp, one seizure that stopped. After airway and glucose, what is the priority?', ['Lumbar puncture and broad antibiotics', 'Ibuprofen by mouth', 'Cooling fan and dry sheets', 'Cold water, wet towels and ice now'], 3, 'This is classic heat stroke in a child: get below 39 °C within 30 minutes with water, by tub or by constantly changed ice-water towels. A dry fan moves little heat. A lumbar puncture may follow if the story does not fit, but it cannot come before cooling. Fever drugs do not help.', ['heatmerck', 'hotcar']),
  Q('heat-cold', 7, 'A man at 30.5 °C has a pulse of 38, pressure 92/60 and a hump at the end of every QRS. What does he need?', ['Transcutaneous pacing at 80', 'Immediate cath lab activation', 'Gentle handling and trunk warming', 'Atropine 1 mg, repeated'], 2, 'A slow pulse and J waves are what this temperature does; both leave as he warms. Pacing and atropine are pointless and handling can start fibrillation. Computers misread J waves as an infarct, so read the tracing yourself.', ['coldmerck', 'rewarm', 'wmscold']),
];
const heatC = C('heat-cold', [
  ['Heat stroke', 'Core above 40 °C (104 °F) plus a sick brain: confusion, seizure or coma'],
  ['Heat exhaustion', 'Unwell in the heat, core below 40 °C, clear mind'],
  ['Cooling goal', 'Below 39 °C within 30 minutes; wanted rate above 0.15 °C per minute'],
  ['Fastest field cooling', 'Cold or ice water tub, stirred: 0.13 to 0.35 °C per minute'],
  ['Fever drugs in heat stroke', 'None. The set point is normal. No dantrolene either'],
  ['Stages of hypothermia', 'Mild 35 to 32, moderate 32 to 28, severe below 28 °C'],
  ['J wave (Osborn)', 'Hump at the QRS and ST junction in a cold patient'],
  ['Epinephrine and cold', 'None below 30 °C; every 6 to 10 minutes from 30 to 35 °C'],
  ['HOPE score', 'Survival on bypass from age, sex, temperature, potassium, CPR minutes, asphyxia. Warm at 10% or more'],
  ['Frostbite thaw', 'Water 37 to 39 °C, about 30 minutes, only if it will not freeze again'],
]);
const heatCases: CaseFile[] = [
  { id: 'case-heat-cold-1', topic: 'heat-cold', title: 'Third lap', setting: 'Zoe, 14, brown skin, collapses at a cross-country meet near Orlando. 33 °C and humid.', takeaway: 'Hot plus confused means water now. She was under 39 °C in 13 minutes because nobody waited for a hospital.', src: ['ev-acsm', 'ev-heatmerck', 'ev-wmsheat'], steps: [
    { prompt: 'She is sweaty, says it is Christmas and tries to stand. What do you need to know in the next minute?', data: data([['HR', '172', 'high'], ['RR', '32', 'high'], ['Forehead', '37.9 °C']]), choices: [
      { text: 'Rectal temperature', correct: true, feedback: 'Right. The forehead reading misleads in a sweating runner. Hers is 41.2 °C.' },
      { text: 'A second forehead reading', feedback: 'The same error twice.' },
      { text: 'Orthostatic pressures', feedback: 'They do not tell you whether she is dying of heat.' } ] },
    { prompt: 'Core 41.2 °C. There is a tub, ice and a tarp. The coach wants her in the ambulance.', choices: [
      { text: 'Into the tub, up to the neck, arms held', correct: true, feedback: 'Right. Cool first, transport second. One person holds the head, one checks the pulse.' },
      { text: 'Ice packs to groin, neck and armpits, then drive', feedback: 'Ice packs alone cool too slowly, and the 25-minute drive is lost time.' },
      { text: 'Shade, sports drink, wait 10 minutes', feedback: 'That is care for heat exhaustion. She is confused.' } ] },
    { prompt: 'After 13 minutes the probe reads 38.9 °C and she asks for her mother.', choices: [
      { text: 'Ten more minutes in the ice', feedback: 'She will overshoot into hypothermia.' },
      { text: 'Out, dry, probe stays in, go', correct: true, feedback: 'Right. The temperature drifts down after the water, so keep measuring.' },
      { text: 'Out and home with her parents', feedback: 'Muscle, liver and kidney injury can appear hours later.' } ] },
    { prompt: 'In the emergency department.', data: data([['CK', '4,800 U/L', 'high'], ['K', '4.9 mmol/L'], ['Creatinine', '1.3 mg/dL', 'high'], ['Glucose', '71 mg/dL']]), choices: [
      { text: 'Acetaminophen to keep it down', feedback: 'It has no role in heat stroke and strains the liver.' },
      { text: 'Discharge, recheck CK in a week', feedback: 'Kidney injury and rising muscle enzymes need repeat labs now.' },
      { text: 'Fluids, repeat labs, admit', correct: true, feedback: 'Right. Follow muscle, kidney, liver, clotting and potassium.' } ] },
    { prompt: 'Her mother asks when she can run.', choices: [
      { text: 'As soon as she feels well and is back at school', feedback: 'Feeling well comes before the liver and muscle are well.' },
      { text: 'A week off, normal labs, then in steps', correct: true, feedback: 'Right. At least 7 days off, then a stepwise return, full competition at about 2 to 4 weeks if all goes well.' },
      { text: 'Never again in summer', feedback: 'Most athletes recover fully within weeks.' } ] } ] },
  { id: 'case-heat-cold-2', topic: 'heat-cold', title: 'Cold January, Panhandle', setting: 'Walter, 71, very light skin, lives alone without heating. Found on the kitchen floor in wet clothes.', takeaway: 'Long pulse check, gentle hands, heat to the trunk, and a search for the reason he fell. The slow rhythm healed with the temperature.', src: ['ev-wmscold', 'ev-rcuk', 'ev-coldmerck', 'ev-paal'], steps: [
    { prompt: 'He does not answer. You feel no pulse in 10 seconds.', choices: [
      { text: 'Feel on, up to a minute', correct: true, feedback: 'Right. At second 40 you feel a slow, thin pulse of 34. Compressions could have started fibrillation.' },
      { text: 'Start compressions at once', feedback: 'He has a pulse of 34. In a cold patient the check takes up to a minute.' },
      { text: 'Call the time of death', feedback: 'Cold and stiff is not dead.' } ] },
    { prompt: 'Now what?', data: data([['Core', '29.6 °C', 'low'], ['HR', '34', 'low'], ['BP', '84/50', 'low'], ['ECG', 'slow AF, J waves']]), choices: [
      { text: 'Sit him up and walk him to the bed', feedback: 'Moving limbs sends cold blood to the heart.' },
      { text: 'Hot bath for arms and legs', feedback: 'That opens limb vessels: pressure and core temperature drop.' },
      { text: 'Flat, dry, warm air on the trunk, warm saline', correct: true, feedback: 'Right. Lift gently, cut the clothes, heat the trunk.' } ] },
    { prompt: 'The machine prints "ACUTE MI". You see humps at the end of each QRS.', choices: [
      { text: 'Give aspirin and call cardiology now', feedback: 'The humps are J waves. Look again after warming.' },
      { text: 'Read them as J waves, warm, repeat', correct: true, feedback: 'Right. Computer reads cannot tell J waves from injury current.' },
      { text: 'Start pacing for the slow rate', feedback: 'The heart rate rises with the temperature. A wire can set off fibrillation.' } ] },
    { prompt: 'Why did he fall? Glucose is 38 mg/dL.', choices: [
      { text: 'Treat glucose, then look for more', correct: true, feedback: 'Right. Low sugar stops shivering. Still check for sepsis, stroke, low thyroid, hip fracture.' },
      { text: 'Age explains it; no more tests', feedback: 'Indoor hypothermia in an older person is often a sign of another illness.' },
      { text: 'CT of the head first, sugar can wait', feedback: 'Useful, but the sugar kills first.' } ] } ] },
];

/* ═════════════ 2. water and altitude ═════════════ */
const water: Topic = {
  id: 'water-altitude', name: 'Drowning, diving and altitude', short: 'Water, height', pillar: 'poison', hue: 200, icon: 'Waves',
  oneLiner: 'Drowning needs air first. A diver who passes out on surfacing needs a chamber. A climber who staggers needs to go down.',
  bigIdeas: [
    'Drowning stops the breathing before it stops the heart. Breaths are the treatment, not an extra.',
    'The word covers everything from a cough to an arrest. There is no "dry" or "secondary" drowning that strikes a healthy child days later.',
    'Six quiet hours with normal breathing, oxygen level and thinking make a safe trip home.',
    'Gas follows pressure. It doubles in volume from 10 meters to the surface, so holding the breath on the way up tears lungs even from shallow water.',
    'Headache at height is a warning. Stagger or breathlessness at rest is an order to go down.',
    'A fence on all four sides of the pool saves more toddlers than any emergency department.',
  ],
  tools: ['drowning-grade', 'dive-lab', 'climb-planner'],
  facts: [
    F('What drowning means', '- **Drowning**: breathing trouble from being under or in a liquid. It is fatal or nonfatal.\n- **Words to drop**: near, dry, wet, delayed and secondary drowning. They name no separate disease and frighten parents.\n- **Submersion**: airway under water. **Immersion**: splashed or held in it with the head out.', ['jts']),
    F('How water harms', 'A little water washes out surfactant, small air sacs collapse, and blood passes them without oxygen. The heart slows, then stops, from lack of oxygen. Fresh or salt water makes no difference to the first hours of care.', ['jts', 'aha']),
    F('Breaths first', 'In arrest, start with rescue breaths (European and military texts say 5) and then normal CPR **with** breaths. The 2025 American Heart Association guideline puts CPR with breaths before fetching or attaching the defibrillator. A trained rescuer adds oxygen as high as it goes. Never do abdominal thrusts: they bring up stomach contents and waste time.', ['aha', 'jts', 'wmsdrown'], { updated: 'Updated 2025' }),
    F('Six grades by look and stethoscope', 'Grade and deaths in the hospital:\n- 1 cough, clear lungs: 0%\n- 2 crackles in some fields: 1%\n- 3 lung edema, normal pressure: 4 to 5%\n- 4 lung edema and low pressure: 18 to 22%\n- 5 not breathing, has a pulse: 31 to 44%\n- 6 arrest: 88 to 93%\n\nGrades 3 to 6 go to intensive care.', ['jts']),
    F('Who goes home', 'Mild signs and a clear mind: watch 6 hours (Wilderness Society 2024; the military guideline says 4 to 6). Children: the **submersion score** gives one point each for normal thinking, normal breathing rate, no labored breathing, no airway support, normal pressure. Four or five points suggest safe discharge at 8 hours: sensitivity 88% (CI 73 to 97), specificity 63% (CI 45 to 79), built in one hospital. A normal first film neither clears nor keeps a child.', ['wmsdrown', 'jts', 'shenoi'], { varies: true }),
    F('What not to do', 'No collar without a dive, a slide, a boat or signs of injury. No antibiotics or steroids to prevent trouble; treat pneumonia if it comes. Aim for an oxygen level of 92 to 96%. If breathing stays hard, use pressure (CPAP or see Intubation). Ask why this swimmer went under: seizure, fainting, long QT, alcohol, injury.', ['jts', 'wmsdrown']),
    F('When to stop', 'Under 6 minutes of submersion gives the best odds: 88% of open-water victims with a good outcome were in that group. The Wilderness Society calls it reasonable to stop after more than 30 minutes under water warmer than 6 °C (43 °F), more than 90 minutes in colder water, or 25 minutes of continuous CPR without a pulse. Very cold water and a very cold child change the rule: see [[heat-cold]].', ['afpdrown', 'wmsdrown']),
    F('Advice for families', 'Drowning kills more US children aged 1 to 4 than any other cause. Four-sided fence at least 4 feet high with a self-closing, self-latching gate (odds of drowning 0.27 against no fence, CI 0.16 to 0.47). One named adult watches, phone away. Lessons, life jackets in open water, empty the tub and the bucket.', ['cdcdrown', 'afpdrown']),
    F('Squeeze and burst', '- **Ear squeeze**: the commonest diving injury. Pain on the way down, blood behind the drum. No diving until it heals.\n- **Lung barotrauma**: breath held on the way up. Chest pain, crackling neck, collapsed lung.\n- **Arterial gas embolism**: air reaches the brain. Unconscious on surfacing or within **10 minutes**, even from 1 meter.', ['dive', 'agetab']),
    F('The bends', '**Decompression sickness**: nitrogen dissolved at depth comes out as bubbles.\n- **Type I**: deep ache in elbow or shoulder, itch, mottled skin.\n- **Type II**: weak legs, numbness, bladder trouble, vertigo, chest symptoms.\n\nHalf start within 1 hour of surfacing, 90% by 6 hours. A normal scan does not exclude it.', ['dcs']),
    F('Diver plan', 'Mask oxygen at 100%, lie flat, fluids, look for a collapsed lung before a chamber or a flight. Call Divers Alert Network, +1-919-684-9111, and the nearest chamber even if the diver feels better, because relapse occurs. Helicopter below 2,000 feet (610 m). Flying after diving: 12 hours after one no-stop dive, 18 after repeated dives, 24 to 48 after decompression stops.', ['dive', 'dcs', 'dan', 'aha']),
    F('Three altitude illnesses', '- **Acute mountain sickness**: headache plus nausea, tiredness or dizziness, 2 to 12 hours after arrival. A first headache after day 3 at the same height is something else.\n- **High-altitude cerebral edema**: confusion or a wide, staggering walk.\n- **High-altitude pulmonary edema**: breathless at rest, cough, pink froth, oxygen level often 50 to 70%.\n\nA toddler shows it as fussing, poor feeding and bad sleep.', ['alt', 'altmsd']),
    F('Climb slowly', 'Do not sleep above 2,750 m (9,000 ft) on the first night when coming from below 1,200 m. Above 3,000 m raise the bed by at most 500 m a night, with an extra night every 1,000 m. Never sleep higher with symptoms. Moderate or high risk: acetazolamide from the day before.', ['alt', 'altafp']),
    F('Altitude drugs', '- **Acetazolamide**, prevent: adult 125 mg twice a day (250 mg above 100 kg). Child 1.25 mg/kg every 12 h, max 125 mg (older US summary 2.5 mg/kg).\n- **Acetazolamide**, treat: 250 mg twice a day. Child 2.5 mg/kg every 12 h, max 250 mg.\n- **Dexamethasone**, treat: sickness 4 mg every 6 h; brain edema 8 mg, then 4 mg every 6 h. Child 0.15 mg/kg every 6 h, max 4 mg. Not for prevention in children.\n- **Nifedipine** slow release, lung edema: 30 mg every 12 h in adults, when oxygen and descent are not at hand.\n\nA sulfa antibiotic rash does not bar acetazolamide.', ['alt', 'altafp'], { varies: true, updated: 'Child dose changed' }),
    F('Go down', 'Stagger, confusion or breathlessness at rest: descend 500 to 1,000 m now, with oxygen to above 90%. A portable pressure bag buys time when weather blocks the path. Drugs never replace descent.', ['altmsd', 'alt']),
  ],
  traps: [
    'Compression-only CPR for a drowned child.',
    'Collar and board for every swimmer.',
    'Telling parents to watch for "secondary drowning" all week.',
    'Sending home a diver whose weak arm got better on oxygen.',
    'Calling the bends a strained shoulder because the dive computer was happy.',
    'Giving dexamethasone at 4,300 m and staying the night.',
  ],
};
const waterQ: Question[] = [
  Q('water-altitude', 1, 'A 4-year-old is pulled limp from a pool, not breathing, no pulse. You are alone, trained, with a pocket mask. The defibrillator is at the clubhouse. First?', ['Run for the defibrillator', 'Five abdominal thrusts', 'Compressions without breaths', 'Rescue breaths, then CPR'], 3, 'Drowning stops the heart by lack of oxygen, so breaths come first and CPR with breaths comes before the defibrillator. Compressions alone circulate blood without oxygen. Abdominal thrusts are not recommended at any time in drowning.', ['aha', 'wmsdrown', 'jts']),
  Q('water-altitude', 2, 'A 7-year-old swallowed water in the sea. Now: cough, clear lungs, normal breathing rate, oxygen 98%, alert. The mother has read about secondary drowning. Best plan?', ['Admit for 24 hours', 'Observe about 6 hours, then home', 'Antibiotics and discharge with a chest film', 'Chest film every 2 hours'], 1, 'This is grade 1 with 0% deaths. Watch for about 6 hours, and send her home if she stays well. The term secondary drowning names no real disease, prophylactic antibiotics do not help, and films do not decide.', ['wmsdrown', 'jts']),
  Q('water-altitude', 3, 'A drowned swimmer breathes, has froth at the mouth, crackles everywhere, and a pressure of 74/40. Grade and expected death rate?', ['Grade 2, about 1%', 'Grade 3, about 5%', 'Grade 4, about 20%', 'Grade 5, about 40%'], 2, 'Lung edema with low pressure is grade 4, with 18 to 22% deaths. With a normal pressure it would be grade 3 at 4 to 5%. Grade 5 has stopped breathing but keeps a pulse.', ['jts']),
  Q('water-altitude', 4, 'A diver shoots up from 9 m, screams, and is unconscious 2 minutes later. What is it?', ['Arterial gas embolism', 'Type I decompression sickness', 'Inner ear squeeze', 'Nitrogen narcosis'], 0, 'Loss of consciousness on surfacing or within 10 minutes is gas embolism until proven otherwise: air from a burst lung reached the brain. The bends usually take longer, 50% within an hour. Narcosis clears on the way up.', ['dive', 'agetab']),
  Q('water-altitude', 5, 'After three dives in Key Largo a woman has shoulder ache and patchy numb legs 4 hours later. She plans to fly home tonight. Best advice?', ['Ibuprofen and a sling', 'Fly, the cabin has pressure', 'MRI first, then decide', '100% oxygen and a chamber'], 3, 'Numb legs make this type II decompression sickness: oxygen at once and recompression without waiting for scans. A cabin at a pressure of about 2,400 m makes bubbles grow. A painkiller would hide a spinal cord injury.', ['dcs', 'dive']),
  Q('water-altitude', 6, 'A family flies to 3,500 m in one day. The 20 kg child needs prevention. By the CDC 2026 table, which dose of acetazolamide?', ['12.5 mg every 12 hours', '25 mg every 12 hours', '125 mg every 12 hours', '250 mg every 12 hours'], 1, 'Prevention in children is 1.25 mg/kg every 12 hours, so 25 mg, with a cap of 125 mg. The older summary used 2.5 mg/kg. The 125 mg dose is for adults. Dexamethasone is not used to prevent altitude illness in children.', ['alt', 'altafp']),
  Q('water-altitude', 7, 'At 4,200 m a trekker with a headache now walks like a drunk and answers slowly. Oxygen level 82%. The key step?', ['Sleep here and reassess at dawn', 'Acetazolamide 250 mg', 'Descend at least 500 m now', 'Two liters of saline'], 2, 'Stagger and confusion mean cerebral edema, which can end in coma within a day. Descend 500 to 1,000 m, with oxygen and dexamethasone 8 mg on the way. Waiting for morning is how people die, and acetazolamide works too slowly.', ['altmsd', 'alt']),
];
const waterC = C('water-altitude', [
  ['Drowning (definition)', 'Breathing trouble from being submerged or immersed in liquid: fatal or nonfatal'],
  ['First act in drowning arrest', 'Rescue breaths, then CPR with breaths, before the defibrillator'],
  ['Drowning grade 3 and 4', 'Lung edema with normal pressure (4 to 5% die); with low pressure (18 to 22%)'],
  ['Submersion score for children', 'Thinking, breathing rate, no labored breathing, no airway support, pressure: 4 or more suggests home at 8 h'],
  ['Observation after mild drowning', '6 hours (4 to 6 in some guidelines) with normal breathing and thinking'],
  ['Arterial gas embolism', 'Unconscious on surfacing or within 10 minutes: oxygen, flat, chamber'],
  ['Decompression sickness timing', '50% within 1 hour, 90% by 6 hours after surfacing'],
  ['No flying after diving', '12 h one no-stop dive, 18 h repeated dives, 24 to 48 h after stops'],
  ['Cerebral edema at altitude', 'Stagger or confusion: descend, oxygen, dexamethasone 8 mg then 4 mg every 6 h (child 0.15 mg/kg)'],
  ['Safe climb', 'Above 3,000 m sleep at most 500 m higher each night; extra night every 1,000 m'],
]);
const waterCases: CaseFile[] = [
  { id: 'case-water-altitude-1', topic: 'water-altitude', title: 'Backyard pool', setting: 'Mateo, 2, light brown skin, 13 kg, found floating in Miami. Under water for about 2 minutes.', takeaway: 'Breaths brought him back. Hours of calm breathing, not a film, sent him home, and the open gate got fixed.', src: ['ev-aha', 'ev-jts', 'ev-wmsdrown', 'ev-shenoi', 'ev-cdcdrown'], steps: [
    { prompt: 'His uncle, a nurse, lifts him out. Blue lips and gray tongue, no breathing, pulse 50.', choices: [
      { text: 'Turn him over and pat out the water', feedback: 'Water in the lungs cannot be poured out. Each second without air counts.' },
      { text: 'Rescue breaths', correct: true, feedback: 'Right. After five breaths he gasps and the pulse climbs to 130.' },
      { text: 'Wait for the ambulance oxygen', feedback: 'Mouth to mouth works when there is no oxygen.' } ] },
    { prompt: 'Emergency department, 25 minutes later.', data: data([['HR', '148', 'high'], ['RR', '44', 'high'], ['SpO2 on air', '90%', 'low'], ['BP', '92/54'], ['Lungs', 'crackles both bases']]), choices: [
      { text: 'Grade 2: oxygen and watch closely', correct: true, feedback: 'Right. Crackles in some fields, normal pressure. Target 92 to 96%.' },
      { text: 'Grade 4: intensive care and pressors', feedback: 'His pressure is normal and there is no froth.' },
      { text: 'Grade 1: home in an hour', feedback: 'Low oxygen and crackles are beyond grade 1.' } ] },
    { prompt: 'The student asks for a collar and ceftriaxone.', choices: [
      { text: 'Both, to be safe', feedback: 'No dive, no slide, no injury: no collar. Antibiotics do not prevent pneumonia here.' },
      { text: 'Neither', correct: true, feedback: 'Right. Neck injury is rare without a mechanism.' },
      { text: 'Collar only', feedback: 'It frightens him and makes breathing harder.' } ] },
    { prompt: 'Eight hours later: playing, RR 26, 98% on air, clear lungs. Score 5 of 5.', choices: [
      { text: 'Admit two more days to watch for delayed drowning', feedback: 'That disease does not exist. Lung trouble shows itself in the first hours.' },
      { text: 'Home if a repeat film is normal', feedback: 'A film does not decide. The child does.' },
      { text: 'Home, with return advice and a fence talk', correct: true, feedback: 'Right. Return for hard breathing, sleepiness or fever. Four-sided fence, 4 feet, self-latching gate.' } ] } ] },
  { id: 'case-water-altitude-2', topic: 'water-altitude', title: 'The summit can wait', setting: 'Priya, 28, brown skin, flew to 3,600 m yesterday and walked to 4,300 m today.', takeaway: 'A headache became a stagger overnight. Descent is the cure; drugs and oxygen carry you there.', src: ['ev-alt', 'ev-altmsd', 'ev-altafp'], steps: [
    { prompt: 'Evening at 4,300 m: headache, nausea, poor sleep last night. Straight walk, clear mind.', data: data([['SpO2', '84%', 'low'], ['HR', '98']]), choices: [
      { text: 'Push on tomorrow, she will adapt better higher up', feedback: 'Never sleep higher with symptoms.' },
      { text: 'Stay here, acetazolamide 250 mg twice a day', correct: true, feedback: 'Right. This is acute mountain sickness. Rest, treat, watch; go down if no better.' },
      { text: 'Sleeping pill and an early start', feedback: 'It can deepen low oxygen at night and hides the warning signs.' } ] },
    { prompt: 'At 3 a.m. she cannot walk heel to toe and calls her friend by the wrong name.', choices: [
      { text: 'More acetazolamide', feedback: 'Too slow for a swelling brain.' },
      { text: 'Let her sleep until light', feedback: 'Coma can follow within a day.' },
      { text: 'Go down now, dexamethasone 8 mg, oxygen', correct: true, feedback: 'Right. Then 4 mg every 6 hours. Aim for at least 500 to 1,000 m lower.' } ] },
    { prompt: 'A storm blocks the path for two hours. You have a pressure bag.', choices: [
      { text: 'Use the bag, leave when the storm ends', correct: true, feedback: 'Right. It imitates a lower height and buys time, nothing more.' },
      { text: 'Use the bag, then finish the trek', feedback: 'Symptoms return after she comes out.' },
      { text: 'Leave the bag closed, it is unproven', feedback: 'It helps while descent is blocked.' } ] },
    { prompt: 'Her nephew, 24 kg, will travel to 3,400 m next year in one day. What would you offer him?', choices: [
      { text: 'Dexamethasone 4 mg twice a day', feedback: 'Not recommended for prevention in children.' },
      { text: 'Acetazolamide 30 mg every 12 hours', correct: true, feedback: 'Right. 1.25 mg/kg every 12 hours from the day before, and a slower trip is better still.' },
      { text: 'Acetazolamide 250 mg every 12 hours', feedback: 'That is an adult treatment dose.' } ] } ] },
];

/* ═════════════ 3. venom ═════════════ */
const venom: Topic = {
  id: 'venom', name: 'Snakes, spiders, stings and the sea', short: 'Venom', pillar: 'poison', hue: 100, icon: 'Bug',
  oneLiner: 'Draw the line, write the time, repeat. The moving edge and the clotting tests decide the antivenom, not the snake’s photo.',
  bigIdeas: [
    'Pit viper venom digests tissue and clotting factors. Coral snake venom blocks nerves and leaves the bite looking harmless.',
    'Everything people do with a knife, a cord, ice or suction makes a bite worse. Phone, ring off, limb up, drive.',
    'A child gets the same number of vials as an adult: the dose matches the venom, not the body.',
    'A tight, blue, swollen leg after a rattlesnake usually has venom under the skin, not a closed compartment. More antivenom comes before a scalpel.',
    'Most "spider bites" are skin infections, above all outside brown recluse country.',
    'Fish spines answer to hot water. Allergy to a sting answers to epinephrine.',
  ],
  tools: ['snake-line', 'who-bit-me', 'sea-first-aid'],
  facts: [
    F('Six Florida snakes', '- **Pit vipers** (triangular head, heat pit between eye and nostril): eastern diamondback, pygmy rattlesnake, cottonmouth, nearly statewide; timber rattlesnake in the north; copperhead only in the Panhandle.\n- **Coral snake**: thin, black snout, red bands touching yellow. Statewide except the Keys. The color rhyme works only for North American coral snakes.', ['ufsnake']),
    F('What to do on the spot', 'Move away from the snake, sit, take off rings and shoes, keep the limb still and raised, call Poison Control (1-800-222-1222) and drive to a hospital. A photo from a distance helps. Do not cut, suck, freeze, shock or tie. Pressure wraps are not advised for US pit vipers: they trap venom in the limb.', ['uta', 'ufsnake']),
    F('The words you chart', '- **Dry bite**: fang marks, no venom effect.\n- **Leading edge**: the farthest point of swelling or tenderness.\n- **Initial control**: edge stopped, clotting tests improving, whole-body signs gone.\n- **Recurrence**: swelling or bad clotting returns after control.', ['uta']),
    F('The line and the clock', 'Mark the leading edge with a pen and the time every **15 to 30 minutes**. Raise the limb. Send platelets, fibrinogen, INR and hemoglobin. No signs at all: watch at least 8 hours. Mild swelling that has stopped: 12 to 24 hours with repeat tests.', ['uta']),
    F('Who gets antivenom', 'Any of three:\n- swelling that keeps moving\n- abnormal platelets, fibrinogen or INR\n- low pressure, bleeding, vomiting, swelling of the face or airway\n\nA small, still swelling with normal tests needs none.', ['uta']),
    F('Vials for pit vipers', '- **CroFab**: 4 to 6 vials in 250 mL over 60 minutes; 8 to 12 in shock or serious bleeding. Repeat until control, then 2 vials every 6 hours for up to 3 doses.\n- **Anavip**: 10 vials in 250 mL over 60 minutes, repeat 10 until control, then watch 18 hours; 4 more vials if signs return.\n- Start either at 25 to 50 mL/h for 10 minutes with epinephrine at hand.\n- **Children: the same vials.** Only the fluid volume may shrink.', ['uta', 'crofab', 'anavip'], { varies: true }),
    F('After control', 'Clotting can fail again days later. In the trial, late trouble came in 10.3% and 5.3% of the two Anavip groups and in 29.7% with the comparison antivenom, though the planned superiority test was not met. After a rattlesnake bite or any abnormal test: labs again at 2 to 3 days and 5 to 7 days, no NSAIDs, no elective surgery. Rash and joint pain in the second week mean serum sickness.', ['anavip', 'uta']),
    F('The compartment myth', 'Swelling, pain and tight skin after a viper bite look like compartment syndrome and almost never are. Measure the pressure before anyone cuts. Preventive fasciotomy, routine antibiotics and blood products for numbers alone are not advised.', ['uta']),
    F('Coral snake', 'Little pain, tiny marks, then double vision, droopy lids, slurred speech, weak breathing, up to **13 hours** later. Observe at least 24 hours with hourly nerve and breathing checks. Antivenin: 3 to 5 vials with the first signs; the label says not to treat people without signs. A child may need fewer; run it at 4 mL a minute at most. Serious weakness is seen in about 5%, and up to half of bites may be dry.', ['coral', 'corallbl'], { varies: true }),
    F('Coral antivenin supply', 'One US product exists. Lot CL6814 may be used until December 31, 2026 (letter of July 1, 2026). Call Poison Control early to find vials and to hear the current date.', ['corallot'], { updated: 'Updated July 2026' }),
    F('Black widow', 'A pinprick, then cramps that climb from the limb to belly, back or chest within an hour, with sweat and high pressure. The belly can be as hard as a board: it mimics appendicitis. Opioid and a benzodiazepine first. Severe pain that does not yield, a small child, pregnancy or an older person: one vial of antivenin (same dose for a child) in 10 to 50 mL over 15 minutes. Horse serum: be ready for anaphylaxis.', ['spider', 'widow', 'arthro']),
    F('Brown recluse', 'It lives in the Midwest and south central US, not in most of Florida. True bites turn pale, blue and dark over 1 to 3 days. A red, hot, pus-filled "bite" is MRSA until shown otherwise. Wound care only: no treatment is proven, and dapsone is not advised. A child with fever, dark urine or pallor after a bite may be breaking down blood.', ['spider']),
    F('Scorpions, bees and fire ants', '- **Scorpion**: only the Arizona bark type causes roving eyes, thrashing and drooling, mostly in children. Anascorp 3 vials over 10 minutes, then 1 vial every 30 to 60 minutes. Florida stings hurt and pass.\n- **Bee**: remove the stinger at once, pluck or scrape.\n- **Fire ant**: ring of stings, sterile blister the next day. Leave it closed, no antibiotics.\n- Hives plus breathing or pressure trouble: epinephrine, see [[anaphylaxis]].', ['anascorp', 'arthro', 'faid', 'fireant']),
    F('Stings from the sea', '- **Stingray, lionfish**: hot water 40 to 45 °C for 30 to 90 minutes. After stingray 88% were pain free within 30 minutes with hot water alone. Look for a spine; a film can miss it. Deep stingray wounds: antibiotics are reasonable.\n- **Jellyfish**: rinse with **sea** water, lift tentacles off, then heat 41 to 45 °C for 20 minutes.\n- Vinegar: not for most US stings; it may help after a Portuguese man-of-war.', ['ray', 'lion', 'jelly'], { varies: true }),
    F('Sick from the fish', '- **Ciguatera**: barracuda, grouper, amberjack. Gut trouble in 3 to 6 hours, then tingling, and **cold feels like burning**. Cooking does not destroy it. Care for symptoms.\n- **Scombroid**: warm tuna or mahi, flushing and hives in 10 to 60 minutes. It is histamine, not allergy: antihistamine.', ['fish']),
  ],
  traps: [
    'Fewer vials for a small child.',
    'Sending home a coral snake bite after two calm hours.',
    'Fasciotomy for a tight leg without a measured pressure.',
    'Stopping labs at discharge after a rattlesnake bite.',
    'Calling an abscess in Tampa a brown recluse bite.',
    'Rinsing a jellyfish sting with fresh water.',
  ],
};
const venomQ: Question[] = [
  Q('venom', 1, 'A 6-year-old, 20 kg, was bitten on the foot by a cottonmouth. Swelling moved from ankle to mid calf in 2 hours. Your hospital stocks Fab antivenom (CroFab). First dose?', ['4 to 6 vials', '1 vial', '2 vials', 'None unless platelets fall'], 0, 'Swelling that keeps moving is reason enough. Children get the full 4 to 6 vials, because the dose matches the venom. Scaling by weight leaves venom free, and waiting for platelets lets tissue die.', ['uta', 'crofab']),
  Q('venom', 2, 'Which first aid step for a rattlesnake bite helps?', ['Tourniquet above the bite', 'Ice bath', 'Cut and suction', 'Rings off, limb up'], 3, 'Swelling will turn a ring into a tourniquet, and a raised limb swells less. Tourniquets and ice add tissue loss. Suction removes no meaningful venom and damages the skin.', ['uta']),
  Q('venom', 3, 'A gardener in Gainesville was bitten by a thin snake with red bands touching yellow. After 3 hours she feels well and has two pinpricks. Best plan?', ['Home with a phone number and a friend', 'Observe 24 hours, hourly nerve checks', 'CroFab 4 vials, then observe for 12 hours', 'Fasciotomy consult'], 1, 'Coral snake weakness can start up to 13 hours later, so the calm skin means nothing. Watch 24 hours and give coral antivenin at the first sign. CroFab does not cover coral snakes.', ['coral', 'corallbl', 'ufsnake']),
  Q('venom', 4, 'After 6 vials of Fab, swelling stops, platelets rise from 60 to 130 and pressure is normal. What is the next step with this product?', ['Discharge home now', 'Another 6 vials', '2 vials every 6 hours, 3 times', 'Prophylactic antibiotics'], 2, 'This is initial control. The Fab label follows it with 2 vials every 6 hours for up to 18 hours because the fragments leave the blood before the venom does. Six more vials are for failed control. Antibiotics do not prevent anything here.', ['crofab', 'uta']),
  Q('venom', 5, 'A 9-year-old in a woodshed felt a prick on the hand. An hour later: board-hard belly without focal tenderness, sweating, pressure 142/94, normal white count. Most likely?', ['Appendicitis', 'Black widow bite', 'Brown recluse bite', 'Fire ant stings'], 1, 'Widow venom floods the nerve endings with transmitter: cramps, sweat, high pressure and a rigid belly. In appendicitis a rigid belly is tender in one place and pressure is seldom high. Recluse bites cause a skin wound over days.', ['widow', 'spider']),
  Q('venom', 6, 'A fisherman steps on a stingray at Fort Myers Beach. The cut on his foot hurts 10 out of 10. Best first treatment?', ['Ice pack for 20 minutes', 'Vinegar soak', 'Pressure bandage', 'Hot water, 40 to 45 °C'], 3, 'Heat relieves the pain: 88% were free of pain within 30 minutes with hot water alone. Test the water with a healthy hand. Then clean the wound, look for a spine and think of antibiotics. Vinegar and ice do nothing for ray venom.', ['ray', 'lion']),
  Q('venom', 7, 'Four guests flush, itch and get a headache 30 minutes after tuna steaks. What explains it?', ['Four new allergies to one fish', 'Ciguatera', 'Histamine from spoiled fish', 'Norovirus'], 2, 'Scombroid: bacteria in warm fish turn histidine into histamine. Several people at one table make allergy unlikely. Ciguatera needs hours and brings tingling and cold that burns. Antihistamines work.', ['fish']),
];
const venomC = C('venom', [
  ['Leading edge', 'Farthest point of swelling or tenderness: mark with the time every 15 to 30 minutes'],
  ['Initial control', 'Swelling stopped, clotting tests improving, whole-body signs gone'],
  ['CroFab plan', '4 to 6 vials (8 to 12 in shock), repeat to control, then 2 vials every 6 h for 3 doses'],
  ['Anavip plan', '10 vials, repeat 10 to control, watch 18 h, 4 vials if signs return'],
  ['Antivenom dose in a child', 'Same number of vials as an adult'],
  ['Coral snake clock', 'Weakness up to 13 h later: observe 24 h; antivenin 3 to 5 vials with first signs'],
  ['Black widow', 'Climbing cramps, rigid belly, sweat, high pressure: opioid, benzodiazepine, one vial if severe'],
  ['Fire ant blister', 'Sterile, next day: leave closed, no antibiotics'],
  ['Stingray or lionfish pain', 'Hot water 40 to 45 °C, 30 to 90 minutes; search for a spine'],
  ['Cold that burns after reef fish', 'Ciguatera'],
]);
const venomCases: CaseFile[] = [
  { id: 'case-venom-1', topic: 'venom', title: 'Flip-flops at dusk', setting: 'Aaliyah, 5, dark brown skin, 18 kg, bitten on the ankle by a pygmy rattlesnake near Ocala 40 minutes ago.', takeaway: 'The pen line showed the venom moving. Full adult vials stopped it, and the labs on day 3 and day 6 closed the case.', src: ['ev-uta', 'ev-crofab', 'ev-ufsnake'], steps: [
    { prompt: 'Her father tied a belt above the knee and brought ice. First?', data: data([['HR', '132', 'high'], ['BP', '98/60'], ['Foot', 'swollen, taut; bruise shows as a darker purple']]), choices: [
      { text: 'Tighten the belt until the antivenom has run in', feedback: 'It cuts off blood and does not stop venom.' },
      { text: 'Ease the belt, drop the ice, raise the leg', correct: true, feedback: 'Right. Loosen it with a drip in place and the monitor on. Remove shoes and anklets.' },
      { text: 'Suction over the fang marks', feedback: 'It removes no useful amount and injures skin.' } ] },
    { prompt: 'You draw a line at the ankle, 7:10 p.m. When do you look again?', choices: [
      { text: 'In 15 to 30 minutes', correct: true, feedback: 'Right. At 7:40 the edge is 6 cm higher.' },
      { text: 'In 4 hours with the next labs', feedback: 'By then the whole leg may be involved.' },
      { text: 'Only if she complains', feedback: 'Children under-report, and on dark skin redness is hard to see. Feel for tenderness and warmth.' } ] },
    { prompt: 'Moving edge, normal platelets, fibrinogen 140 mg/dL (low). You stock CroFab.', choices: [
      { text: 'Two vials, because she weighs 18 kg', feedback: 'Venom does not scale with the child.' },
      { text: 'Five vials over an hour', correct: true, feedback: 'Right. 4 to 6 vials whatever the weight. Start slowly for 10 minutes.' },
      { text: 'Plasma for the fibrinogen', feedback: 'The venom would eat the new fibrinogen too.' } ] },
    { prompt: 'The calf is tense and hurts with movement. A surgeon offers fasciotomy.', choices: [
      { text: 'Agree at once, time is short', feedback: 'Most of these legs have swelling under the skin, not a closed compartment.' },
      { text: 'Antibiotics and wait', feedback: 'It treats neither venom nor pressure.' },
      { text: 'Measure pressure, more antivenom', correct: true, feedback: 'Right. The pressure is 16 mmHg. After 5 more vials the edge stops.' } ] },
    { prompt: 'Day 2: walking, normal labs after three doses of 2 vials. Discharge with?', choices: [
      { text: 'Labs at day 2 to 3 and 5 to 7, no NSAIDs', correct: true, feedback: 'Right. Clotting can fail again without a sign. Rash and sore joints in week 2 suggest serum sickness.' },
      { text: 'No follow-up needed, the venom is all gone', feedback: 'Late low platelets are the known trap.' },
      { text: 'Ibuprofen for a week', feedback: 'It weakens platelets while clotting may still fall.' } ] } ] },
  { id: 'case-venom-2', topic: 'venom', title: 'A quiet bite', setting: 'Tom, 44, light skin, picked up a "scarlet king" at a campsite near Fort Lauderdale. 90 minutes ago.', takeaway: 'Coral bites look like nothing for hours. The eyelids spoke first.', src: ['ev-coral', 'ev-corallbl', 'ev-corallot', 'ev-ufsnake'], steps: [
    { prompt: 'Two tiny marks between the fingers, no swelling. His photo: black snout, red touching yellow.', choices: [
      { text: 'Scarlet kingsnake: home', feedback: 'That one has a red snout and red touching black.' },
      { text: 'Pygmy rattlesnake: CroFab', feedback: 'Wrong family. CroFab does not work here.' },
      { text: 'Coral snake: admit, call Poison Control', correct: true, feedback: 'Right. Find the vials now, before you need them.' } ] },
    { prompt: 'He feels fine. A colleague wants antivenin at once.', choices: [
      { text: 'Watch hourly, treat the first sign', correct: true, feedback: 'Right. The label says not to treat people without signs; it is horse serum and supply is short. Some centers still treat early, so decide with Poison Control.' },
      { text: 'Give 5 vials now, always', feedback: 'That was once routine. The label now advises against it without signs.' },
      { text: 'Send him home at 8 hours', feedback: 'Eight hours is for a dry pit viper bite. Coral weakness may come at 13.' } ] },
    { prompt: 'Hour 9: droopy lids, double vision, thick speech. Breathing volume a little low.', data: data([['SpO2', '97%'], ['RR', '22', 'high']]), choices: [
      { text: 'CT for stroke first', feedback: 'Both lids after a coral bite: venom. Do not lose the hour.' },
      { text: 'Antivenin 3 to 5 vials, airway team near', correct: true, feedback: 'Right. A normal oxygen level says nothing about tired muscles. Follow breathing volume and neck strength.' },
      { text: 'Wait for the oxygen level to drop', feedback: 'It drops last, when he can no longer move air.' } ] } ] },
];

/* ═════════════ 4. smoke, carbon monoxide, current ═════════════ */
const smoke: Topic = {
  id: 'smoke-co', name: 'Carbon monoxide, smoke and current', short: 'Smoke, current', pillar: 'poison', hue: 340, icon: 'Flame',
  oneLiner: 'A whole family with headache after the storm: oxygen on, everyone out, blood level now. The finger probe will say 98%.',
  bigIdeas: [
    'Carbon monoxide takes the seats meant for oxygen and jams the ones that are left. The blood is full of oxygen-red color and the brain starves.',
    'The oximeter cannot tell the two reds apart. Only a lab CO-oximeter can.',
    'The level tells you about exposure, not about harm. Coma, chest pain and pregnancy count for more than the number.',
    'In smoke, the upper airway swells from heat in the first hours. The lungs fail later.',
    'Electricity enters small and burns deep. Ask for the voltage, the path and whether the patient passed out.',
    'After lightning, go first to the ones who look dead.',
  ],
  tools: ['co-clock', 'fire-patient', 'current-path'],
  facts: [
    F('Where it comes from', 'Generators after a hurricane, in a garage or by a window. Grills and camp stoves indoors, a car in a closed garage, blocked heaters, boats, house fires. Clues: several people and the dog are sick, better outdoors, worse at home. Babies are only fussy or vomit. It looks like flu without fever.', ['cdcco']),
    F('The words', '- **COHb**: hemoglobin carrying carbon monoxide. Above 2% in a nonsmoker or above 9% in a smoker supports the diagnosis.\n- **CO-oximetry**: the lab test on arterial or venous blood that measures it.\n- **Delayed sequelae**: memory, mood or gait trouble days to weeks later.\n- **Hyperbaric oxygen**: 100% oxygen in a chamber at 2 to 3 atmospheres.', ['cdcco', 'comerck']),
    F('The probe that lies', 'A standard oximeter reads COHb as if it carried oxygen, so 98% can hide a third of the blood being useless. Finger CO meters miss about one case in three: sensitivity 0.65 (CI 0.44 to 0.81), specificity 0.93 (CI 0.83 to 0.98). A low reading there does not clear anyone. Send blood.', ['cdcco', 'spco', 'comerck']),
    F('Symptoms against level', 'Headache and nausea can begin at 10 to 20%. Dizziness, confusion, fainting, chest pain, seizure and coma follow, death usually above 60%. The match is loose: a level drawn after an hour on oxygen may look mild in a badly hurt patient. Do not wait for cherry-red skin.', ['comerck', 'cdcco']),
    F('Oxygen is the treatment', 'Tight non-rebreather mask at once, before the result. Half-life of COHb:\n- room air: about 5 hours\n- 100% oxygen by mask: about 85 minutes\n- chamber: about 20 minutes\n\nContinue until symptoms are gone, usually 4 to 5 hours.', ['acepco', 'cdcco']),
    F('Also check', 'ECG in all, troponin with chest pain, age or a high level; glucose; lactate or blood gas; a pregnancy test. After a fire, a sick patient with very high lactate may have more than carbon monoxide: see [[poisoning]]. Call the fire department to test the home before anyone returns.', ['cdcco']),
    F('Chamber or not', 'ACEP 2025 (Level C, the weakest): selected patients may benefit, judged by severity and by distance. One trial of 152 patients: thinking problems at 6 weeks in 25.0% after three chamber sessions against 46.1% (adjusted odds ratio 0.45, CI 0.22 to 0.92). Other trials found no gain. Usual reasons to call: coma or fainting, confusion or gait trouble, heart injury, severe acidosis, level above 25%, pregnancy.', ['acepco', 'weaver', 'cdcco', 'comerck'], { varies: true, updated: 'Updated 2025' }),
    F('Pregnancy and children', 'The fetus holds on to carbon monoxide longer than the mother and suffers at a level she tolerates. CDC calls the chamber the treatment of choice in pregnancy even when she is mildly ill: phone early. Children breathe more air per kilogram, so they are often the first to fall ill in the family.', ['cdcco']),
    F('Going home', 'Symptom free, normal walk and thinking, normal ECG, safe home with a working alarm. Warn about poor memory, mood change and unsteady walking in the next weeks. Recheck nerves and thinking in 2 weeks.', ['cdcco']),
    F('Smoke in the airway', 'Fire in a closed room plus any of these: soot in mouth or nose, carbon in the sputum, burnt nose hair, burns round the mouth, hoarse voice, stridor. Stridor, a changing voice or drooling: airway team now, see Intubation. Swelling shows within hours; no throat swelling at 2 to 6 hours makes upper injury unlikely. Lung injury may appear after 24 hours, and the first film can be normal. Every suspected inhalation injury: call a burn center.', ['smoke', 'aba']),
    F('Current: ask four things', '- **Volts**: 1,000 or more is high voltage in burn protocols (some texts say 500).\n- **Path**: hand to hand and hand to foot cross the heart.\n- **Hold**: alternating current above about 15 mA locks the hand on the wire.\n- **Blackout or fall**.\n\nSmall skin marks hide dead muscle: tight limb, dark urine, high creatine kinase and potassium.', ['elec', 'vumc', 'aba'], { varies: true }),
    F('Who is watched', 'ECG for everyone in the burn protocol. 24 hours on a monitor for high voltage, chest pain, abnormal ECG or loss of consciousness. Household current, no blackout, no symptoms, normal exam and ECG: home. High voltage with dark urine: aim for 1 to 2 mL/kg per hour, limb checks every hour. In pregnancy, check the fetus.', ['vumc', 'elec']),
    F('The toddler and the cord', 'A child who bites a live cord burns the corner of the mouth. The scab falls off after **5 to 10 days** and in up to 1 in 10 the lip artery then bleeds. Show the parents how to pinch the lip between two fingers and hold. Arrange plastic surgery or dental follow-up for the scar.', ['elec']),
    F('Lightning', 'About 10% die, nearly all from arrest at once. The heart may restart by itself while breathing does not, so give breaths and CPR first to those without signs of life: the reverse of normal triage. Cold, blue, pulseless legs after a strike (**keraunoparalysis**) usually recover within hours. Look for a burst eardrum. Go out again 30 minutes after the last thunder.', ['lightning', 'aha']),
  ],
  traps: [
    'Trusting SpO2 98% in a family with headaches.',
    'Calling it a virus and sending them back to the same house.',
    'Dismissing a level of 8% drawn after an hour on oxygen.',
    'Waiting for stridor before calling the airway team.',
    'Judging an electrical burn by its skin marks.',
    'Leaving a lightning victim without pulse because others are screaming.',
  ],
};
const smokeQ: Question[] = [
  Q('smoke-co', 1, 'Two days after a hurricane a couple, their son and the dog are drowsy with headache. Finger probe 99%. Best next step?', ['Rapid flu tests for all, then discharge', 'Oxygen by mask and blood CO-oximetry', 'CT head for the sickest', 'Ondansetron and discharge'], 1, 'Several sick people (and a dog) in one house after a storm point to a generator. Oxygen starts before the result, and only CO-oximetry on blood proves it. The probe reads carbon monoxide hemoglobin as oxygenated, so 99% means nothing.', ['cdcco', 'comerck']),
  Q('smoke-co', 2, 'COHb is 32% and you give 100% oxygen by tight mask. About when will it reach 8%?', ['After about 40 minutes', 'After about 85 minutes', 'After about 10 hours', 'After about 3 hours'], 3, 'From 32 to 8 takes two half-lives. On the mask one half-life is about 85 minutes, so 170 minutes. 40 minutes would be the chamber (20 minutes each), 10 hours room air (5 hours each).', ['acepco']),
  Q('smoke-co', 3, 'Which sentence matches the 2025 ACEP policy on hyperbaric oxygen?', ['Required for all patients above 25%', 'Never useful', 'An option for selected severe patients', 'Best within 24 hours for all'], 2, 'The policy gives a Level C statement: selected patients may benefit, judged by severity and distance. No cut-off is made mandatory. Weaver 2002 found fewer thinking problems, other trials did not.', ['acepco', 'weaver']),
  Q('smoke-co', 4, 'A woman 24 weeks pregnant has mild headache and COHb 14% from a heater. Which plan fits CDC advice?', ['Call the hyperbaric center now', 'Room air, repeat in 6 hours', 'Oxygen until the headache stops', 'Reassure: below 25%'], 0, 'The fetus clears carbon monoxide more slowly and can be harmed when the mother feels only mildly ill, so CDC names the chamber as the treatment of choice in pregnancy. Oxygen by mask runs in the meantime but the end of her headache does not prove the fetus is safe.', ['cdcco']),
  Q('smoke-co', 5, 'A man pulled from a burning flat has soot on his tongue and a voice that got hoarse in the last 20 minutes. SpO2 99%, clear film. What now?', ['Observe for 6 hours', 'Nebulized albuterol, recheck', 'Steroids and discharge', 'Airway team at the bedside'], 3, 'A voice that changes means the throat is swelling, and it can close within hours. A normal film is common early, and the oxygen reading cannot see carbon monoxide. Call the airway team while it is still easy.', ['smoke']),
  Q('smoke-co', 6, 'A 30-year-old touched a kitchen socket for a second. No blackout, no pain, normal exam and ECG. Plan?', ['Home with advice', 'Troponin every 3 hours', '24 hours on a monitor', 'Burn center transfer'], 0, 'Brief household current, no symptoms, no loss of consciousness and a normal ECG allow discharge. A 24-hour monitor is for high voltage, chest pain, abnormal ECG or blackout. Burn protocols do not advise troponin here.', ['elec', 'vumc']),
  Q('smoke-co', 7, 'Lightning hits a soccer team in Tampa. One player screams with burns, one is confused, one lies still without breathing. Whom do you treat first?', ['The one who screams', 'The one who is confused', 'The one who does not breathe', 'All get a tag first'], 2, 'After lightning the triage order turns round: people who breathe will mostly live, and the one in arrest often recovers fully if given breaths and CPR. In other mass casualty events the pulseless would be tagged last.', ['lightning', 'aha']),
];
const smokeC = C('smoke-co', [
  ['COHb that supports the diagnosis', 'Above 2% in a nonsmoker, above 9% in a smoker'],
  ['Half-life of COHb', 'Room air about 5 h, mask 100% oxygen about 85 min, chamber about 20 min'],
  ['Why SpO2 looks normal', 'The probe reads COHb as oxygenated hemoglobin'],
  ['Finger CO meter', 'Sensitivity 0.65: a low reading does not exclude'],
  ['Hyperbaric trial (Weaver 2002)', 'Thinking problems at 6 weeks 25.0% against 46.1%'],
  ['Reasons to call the chamber', 'Coma, fainting, confusion, heart injury, acidosis, above 25%, pregnancy'],
  ['Airway signs after fire', 'Soot, carbon sputum, burnt nose hair, hoarse voice, stridor'],
  ['High voltage', '1,000 volts or more: burn center and 24 h on a monitor'],
  ['Cord bite in a toddler', 'Lip artery can bleed after 5 to 10 days: pinch the lip, come back'],
  ['Lightning triage', 'Treat those without signs of life first'],
]);
const smokeCases: CaseFile[] = [
  { id: 'case-smoke-co-1', topic: 'smoke-co', title: 'After the hurricane', setting: 'Lina, 6, medium brown skin, and her mother Rosa, 33, from Fort Myers. No power for two days.', takeaway: 'A family with one headache and one pet had one cause. Oxygen first, blood next, then a safe house.', src: ['ev-cdcco', 'ev-acepco', 'ev-comerck'], steps: [
    { prompt: 'Lina vomits, Rosa has a headache, no fever. The cat died last night. SpO2 99% for both.', choices: [
      { text: 'Food poisoning: fluids and home', feedback: 'It does not kill the cat, and home is where the source is.' },
      { text: 'Mask oxygen for both, blood COHb', correct: true, feedback: 'Right. Treat before the number. Ask about a generator.' },
      { text: 'Trust the probe, test for flu', feedback: 'The probe cannot see carbon monoxide.' } ] },
    { prompt: 'The generator stands in the garage. Results are back.', data: data([['Lina COHb', '19%', 'high'], ['Rosa COHb', '28%', 'high'], ['Rosa hCG', 'positive', 'high'], ['Rosa ECG', 'normal']]), choices: [
      { text: 'Rosa: call the hyperbaric center', correct: true, feedback: 'Right. Pregnant, and above 25%. Keep the mask on during the call and the ride.' },
      { text: 'Lina: chamber; Rosa: mask only', feedback: 'Rosa has two reasons: the pregnancy and the level.' },
      { text: 'Both: oxygen until under 10%, home', feedback: 'That overlooks the fetus.' } ] },
    { prompt: 'Lina has been on the mask for nearly 3 hours.', data: data([['COHb', '5%', 'high'], ['Exam', 'plays, normal walk']]), choices: [
      { text: 'Stop: below 9% is normal', feedback: 'The 9% limit is for smokers. Go by symptoms, usually 4 to 5 hours.' },
      { text: 'Go on till well, about 4 to 5 hours', correct: true, feedback: 'Right. Then a walk, a few questions, and a safe place to sleep.' },
      { text: 'Send her to the chamber as well', feedback: 'Mild illness, quick recovery, no fainting: the mask is enough.' } ] },
    { prompt: 'What do you say on discharge?', choices: [
      { text: 'Generator outside, alarm, check in 2 weeks', correct: true, feedback: 'Right. Far from doors and windows. Memory, mood or walking trouble in the next weeks: come back.' },
      { text: 'Open a window and the garage door when it runs', feedback: 'An open window lets fumes in. Generators belong far outside.' },
      { text: 'No follow-up is needed', feedback: 'Delayed trouble can start days to weeks later.' } ] } ] },
  { id: 'case-smoke-co-2', topic: 'smoke-co', title: 'Ladder and line', setting: 'Marcus, 38, dark brown skin, touched a 7,200-volt line with an aluminum pole.', takeaway: 'Two coin-sized marks, one dying forearm. Voltage decided the monitor, the urine told of the muscle.', src: ['ev-vumc', 'ev-elec', 'ev-aba'], steps: [
    { prompt: 'He lies near the pole, still touching it.', choices: [
      { text: 'Pull him away by his clothes', feedback: 'At this voltage current can jump to you.' },
      { text: 'Keep away until the power is off', correct: true, feedback: 'Right. A rescuer who falls helps nobody.' },
      { text: 'Push the pole with a wooden broom', feedback: 'Wood is not safe against high voltage.' } ] },
    { prompt: 'Awake now, lost consciousness for a minute.', data: data([['HR', '112', 'high'], ['BP', '138/84'], ['ECG', 'sinus tachycardia'], ['Skin', 'gray, dry mark in the right palm, another on the left foot']]), choices: [
      { text: 'Clean and dress two small burns, then home', feedback: 'The burn runs from palm to foot, under the skin.' },
      { text: 'One troponin, discharge if normal', feedback: 'High voltage and a blackout call for 24 hours of monitoring.' },
      { text: 'Trauma check, 24 h monitor, burn center', correct: true, feedback: 'Right. He also fell: clear the head, neck and spine.' } ] },
    { prompt: 'Two hours later his forearm is hard, he cannot straighten the fingers, urine is tea-colored.', data: data([['CK', '31,000 U/L', 'high'], ['K', '5.9 mmol/L', 'high']]), choices: [
      { text: 'Surgeon now; fluids to 1 to 2 mL/kg per hour of urine', correct: true, feedback: 'Right. Muscle dies from the inside out. Treat the potassium too.' },
      { text: 'Raise the arm, recheck in the morning', feedback: 'By morning the muscle is gone.' },
      { text: 'Wait for the pulse to disappear', feedback: 'A lost pulse is a late sign.' } ] } ] },
];

export const DOMAIN: Domain = {
  sources,
  topics: [heat, water, venom, smoke],
  questions: [...heatQ, ...waterQ, ...venomQ, ...smokeQ],
  flashcards: [...heatC, ...waterC, ...venomC, ...smokeC],
  cases: [...heatCases, ...waterCases, ...venomCases, ...smokeCases],
  notConfirmed: [
    'The Wilderness Medical Society guidelines on heat (2024), hypothermia (2019), drowning (2024) and altitude were read in summaries by the American Family Physician, the society and CDC, not in full.',
    'The hypothermia, hyperthermia and lightning parts of the American Heart Association 2025 guideline were not reached; drug and shock rules in the cold come from the Resuscitation Council UK and the Wilderness Medical Society.',
    'Rewarming rates come from a 2004 review. Newer texts give few numbers.',
    'Death rates by drowning grade come from a 2025 US military guideline that restates the Szpilman series; the original paper was not opened.',
    'The children’s submersion score was read as an abstract; it was built in one hospital and only 80 children had all five items.',
    'Sources differ on acetazolamide for prevention in children: 1.25 mg/kg (CDC 2026) or 2.5 mg/kg (older guideline summary).',
    'CroFab doses come from a hospital copy of a drug monograph and the 2011 consensus paper, not from the label itself.',
    'The curves in the snake, cooling and climb tools are drawn from the published rates or rules; between those points they are teaching models, not patient data.',
    'The amount by which a pulse oximeter misreads with carbon monoxide is drawn as if carboxyhemoglobin were read as oxygenated; real devices differ a little.',
    'That the fetus clears carbon monoxide more slowly than the mother, and that the heart often restarts before breathing after lightning, are standard teaching; the pages read support the advice, not the exact mechanism.',
    'Lightning advice comes from one reference text; the Wilderness Medical Society lightning guideline could not be opened.',
  ],
};
