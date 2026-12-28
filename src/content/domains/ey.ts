import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Eye emergencies: red eye, sudden loss of vision, eye injury.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `ey-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `ey-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `ey-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));
const yes = (text: string, feedback: string) => ({ text, correct: true, feedback });
const no = (text: string, feedback: string) => ({ text, feedback });

const sources: Source[] = [
  S('aafpconj', 'American Academy of Family Physicians. Conjunctivitis: diagnosis and management. Am Fam Physician 2024', 2024, 'https://www.aafp.org/pubs/afp/issues/2024/0800/conjunctivitis.html', 'abstract and introduction only'),
  S('aafppain', 'American Academy of Family Physicians. Evaluation of the painful eye. Am Fam Physician 2026', 2026, 'https://www.aafp.org/pubs/afp/issues/2026/0700/painful-eye-evaluation.html', 'abstract and table 1 only'),
  S('polytrim', 'Polymyxin B and trimethoprim eye drops. Prescribers’ Digital Reference drug summary', 2025, 'https://pdr.net/drug-summary/Polytrim-polymyxin-B-sulfate-trimethoprim-1108', 'summary of the label'),
  S('cdcgon', 'CDC. Gonococcal infections among neonates. STI treatment guidelines 2021', 2021, 'https://cdc.gov/std/treatment-guidelines/gonorrhea-neonates.htm'),
  S('cdcchl', 'CDC. Chlamydial infections. STI treatment guidelines 2021', 2021, 'https://www.cdc.gov/std/treatment-guidelines/chlamydia.htm'),
  S('msdnewborn', 'Merck Manual Professional. Neonatal conjunctivitis', 2025, 'https://www.merckmanuals.com/professional/pediatrics/infections-in-neonates/neonatal-conjunctivitis'),
  S('acv', 'DailyMed. Acyclovir injection, label', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=69a98000-adef-4323-89a7-09e035a257d4'),
  S('ulcer', 'EyeWiki, American Academy of Ophthalmology. Bacterial keratitis', 2025, 'https://eyewiki.aao.org/Bacterial_Keratitis'),
  S('msdangle', 'MSD Manual Professional. Angle-closure glaucoma', 2025, 'https://msdmanuals.com/professional/eye-disorders/glaucoma/angle-closure-glaucoma'),
  S('aaoangle', 'American Academy of Ophthalmology. Need to know: acute angle closure', 2024, 'https://www.aao.org/young-ophthalmologists/yo-info/article/yo-need-to-know-acute-angle-closure'),
  S('ppp', 'American Academy of Ophthalmology. Primary angle-closure disease, preferred practice pattern', 2020, 'https://aao.org/education/preferred-practice-pattern/primary-angle-closure-disease-ppp', '2020 highlights; the 2025 update was not read'),
  S('acz', 'American Society of Health-System Pharmacists monograph. Acetazolamide', 2025, 'https://www.drugs.com/ppa/acetazolamide.html'),
  S('cps', 'Canadian Paediatric Society. Preseptal and orbital cellulitis in children', 2025, 'https://cps.ca/en/documents/position/preseptal-orbital-cellulitis'),
  S('vumc', 'Vanderbilt children’s hospital. Periorbital and orbital cellulitis guideline, July 2026', 2026, 'https://www.vumc.org/childrens-quality-safety/sites/default/files/public_files/Periorbital-Orbital-Cellulitis_CPG_07312026_final.pdf', 'hospital guideline'),
  S('wikizoster', 'EyeWiki, American Academy of Ophthalmology. Herpes zoster ophthalmicus', 2025, 'https://eyewiki.aao.org/Herpes_Zoster_Ophthalmicus'),
  S('msdzoster', 'MSD Manual Professional. Herpes zoster ophthalmicus', 2025, 'https://www.msdmanuals.com/professional/eye-disorders/corneal-disorders/herpes-zoster-ophthalmicus'),
  S('aaozoster', 'American Academy of Ophthalmology EyeNet. Herpes zoster ophthalmicus pearls', 2020, 'https://aao.org/eyenet/article/herpes-zoster-ophthalmicus-pearls'),
  S('valtrex', 'Valacyclovir tablets, label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f8e0d8f8-cb73-4206-a484-88f5c4fbd719'),
  S('zeds', 'Cohen EJ and others. Low-dose valacyclovir in herpes zoster ophthalmicus (ZEDS). JAMA Ophthalmol 2025', 2025, 'https://www.ophth.wisc.edu/blog/2025/04/01/low-dose-valacyclovir-in-herpes-zoster-ophthalmicus-the-zoster-eye-disease-randomized-clinical-trial/', 'abstract only'),
  S('tencraos', 'A randomized trial of tenecteplase in acute central retinal artery occlusion (TenCRAOS). N Engl J Med 2026', 2026, 'https://pubmed.ncbi.nlm.nih.gov/41604638/', 'abstract only'),
  S('theia', 'American College of Emergency Physicians. Central retinal artery occlusion: the THEIA trial and hyperbaric oxygen', 2026, 'https://www.acep.org/uhm/newsroom/march-2026/central-retinal-artery-occlusion', 'summary of the Lancet Neurology 2025 trial'),
  S('aha', 'American Heart Association. Management of central retinal artery occlusion, scientific statement 2021, slide set', 2021, 'https://professional.heart.org/en/science-news/-/media/58569a935a9c4ae285fe4bf4e1875dd1.ashx', 'official slide summary of the statement'),
  S('pocus', 'Propst SL and others. Ocular point-of-care ultrasonography to diagnose posterior chamber abnormalities: meta-analysis. JAMA Netw Open 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12527417/'),
  S('pocusrev', 'Expanding ocular care in the emergency department: review of point-of-care ultrasound (PMC11676468)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11676468/'),
  S('cmaj', 'CMAJ 2012. Acute-onset floaters and flashes: practice summary (PMC3291672)', 2012, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3291672'),
  S('aaopvd', 'American Academy of Ophthalmology. Posterior vitreous detachment, retinal breaks and lattice degeneration, preferred practice pattern', 2024, 'https://aao.org/preferred-practice-pattern/posterior-vitreous-detachment-retinal-breaks-latti', 'highlights page only'),
  S('msdon', 'MSD Manual Professional. Optic neuritis', 2025, 'https://www.msdmanuals.com/professional/eye-disorders/optic-nerve-disorders/optic-neuritis'),
  S('pedon', 'Pediatric optic neuritis: review (PMC10688071)', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10688071'),
  S('fields', 'Trobe J, Neuro-Ophthalmology Virtual Education Library. Visual fields: localizing the lesion', 2020, 'https://novel.utah.edu/collection-materials/jonathan-trobe/fingertips/Visual_Fields/Localizing_The_Lesion.html'),
  S('gca', 'MSD Manual Professional. Giant cell arteritis', 2025, 'https://www.msdmanuals.com/professional/musculoskeletal-and-connective-tissue-disorders/vasculitis/giant-cell-arteritis'),
  S('iih', 'Friedman DI and others. Revised diagnostic criteria for pseudotumor cerebri syndrome in adults and children. Neurology 2013', 2013, 'https://doi.org/10.1212/WNL.0b013e3182a55f17'),
  S('msdburn', 'Merck Manual Professional. Ocular burns', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/eye-trauma/ocular-burns'),
  S('wikiburn', 'EyeWiki, American Academy of Ophthalmology. Chemical injury of the conjunctiva and cornea', 2026, 'https://eyewiki.org/Chemical_(alkali_and_acid)_Injury_of_the_Conjunctiva_and_Cornea'),
  S('ocs', 'Orbital compartment syndrome and lateral canthotomy: review with pearls and pitfalls (PMC7936795)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7936795'),
  S('openglobe', 'American Academy of Ophthalmology EyeNet. Open-globe injury', 2024, 'https://aao.org/eyenet/article/open-globe-injury'),
  S('iofb', 'Open globe injury with intraocular foreign body: review (PMC11402607)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11402607'),
  S('hyphema', 'EyeWiki, American Academy of Ophthalmology. Hyphema', 2025, 'https://eyewiki.aao.org/Hyphema'),
  S('acepabr', 'First10EM. Summary of the ACEP 2024 consensus on topical anesthetics for simple corneal abrasions', 2024, 'https://first10em.com/acep-says-its-ok-to-use-topical-anesthetics-for-simple-corneal-abrasions/', 'summary that quotes the Annals of Emergency Medicine guideline'),
  S('trap', 'Harrison P and others. Pediatric orbital fractures: single-center series (PMC8936037)', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8936037', '13 children'),
  S('tetanus', 'American Family Physician. Dog and cat bites, tetanus table. 2023', 2023, 'https://www.aafp.org/pubs/afp/issues/2023/1100/dog-cat-bites.html'),
  S('crvo', 'EyeWiki, American Academy of Ophthalmology. Central retinal vein occlusion', 2025, 'https://eyewiki.aao.org/Central_Retinal_Vein_Occlusion', 'page not read for this site; statements tied to it are standard teaching'),
  S('abrasion', 'Wipperman JL, Dorsch JN. Evaluation and management of corneal abrasions. Am Fam Physician 2013', 2013, 'https://www.aafp.org/pubs/afp/issues/2013/0115/p114.html', 'page not read for this site; statements tied to it are standard teaching'),
];

/* ───────────── red eye */
const red: Topic = {
  id: 'red-eye', name: 'Red eye', short: 'Red eye', pillar: 'face', hue: 0, icon: 'ScanSearch',
  oneLiner: 'Most red eyes go home. Vision, pupil, cornea and pressure find the ones that must not.',
  bigIdeas: [
    'The eye has vital signs: vision, pupil, pressure. Take them before you name the disease.',
    'Pain, poor vision, a hazy cornea or an odd pupil is not pink eye.',
    'Redness that rings the cornea comes from inside the eye. Redness that fades toward the cornea comes from the surface.',
    'A newborn with pus in the eye has an emergency: count the days since birth.',
    'A swollen lid with a painful, stiff or bulging eye is orbital cellulitis until a scan says no.',
    'Contact lens plus pain is a corneal ulcer until the stain is clean.',
  ],
  tools: ['eye-desk', 'angle-closure', 'preseptal-orbital'],
  facts: [
    F('Words to know', '- Conjunctiva: the clear skin over the white of the eye and inside the lids.\n- Cornea: the clear front window. Keratitis: inflammation of it.\n- Iritis (anterior uveitis): inflammation inside the front chamber.\n- Ciliary flush: a violet-red ring hugging the cornea, a sign of trouble inside.\n- Hypopyon: white cells settled as a pale level in the front chamber.\n- Chemosis: swollen, blister-like conjunctiva.\n- True photophobia: pain when the pupil narrows, even with light shone in the other eye.\n- Septum: the sheet that divides the lid from the orbit.', ['aafpconj', 'aafppain', 'cps']),
    F('The vital signs of the eye', '- Vision, one eye at a time, with glasses on or through a pinhole. No chart: count fingers, hand motion, light.\n- Pupils: size, shape, reaction, then the swinging light for an RAPD (see [[vision-loss]]).\n- Pressure: normal 8 to 21 mmHg. Skip it if the globe may be open.\n- Stain with fluorescein under blue light.\n- Children: a toddler shows vision by fixing on and following a toy, and by protest when you cover the good eye.', ['ocs', 'openglobe', 'aafpconj']),
    F('Red flags that change the plan', 'A painful eye with any of these is an emergency: vision loss, severe light pain, a bulging eye, blood in the front chamber, a corneal ulcer.\n- Two findings point to serious disease: pain as the pupil narrows, and pupils unequal by 1 mm or more with the smaller one in the red eye.\n- Refer also: a newborn, recent eye surgery, blisters on lid or nose, rheumatologic disease, weak immunity.', ['aafpconj', 'aafppain']),
    F('Conjunctivitis: which kind', '- Viral: more in adults, watery, gritty, often both eyes in turn.\n- Bacterial: more in children, thick discharge, lids glued.\n- Allergic: itch, both eyes, season, puffy lids.\nNo single sign tells virus from bacteria. Vision, pupil and cornea are normal in all three. If they are not, change the diagnosis.', ['aafpconj']),
    F('Conjunctivitis: treatment', '- Viral: artificial tears, cold cloths, antihistamine drops, strict hand washing.\n- Allergic: antihistamine drops that also calm mast cells.\n- Bacterial: drops raise the clinical cure rate by 26% over placebo. A script to fill only if no better halves antibiotic use with the same comfort.\n- Trimethoprim-polymyxin B: 1 drop every 3 hours, at most 6 doses a day, 7 to 10 days, from age 2 months.\n- Never send steroid drops home from the ED without a slit lamp exam by an eye doctor.', ['aafpconj', 'polytrim'], { varies: true }),
    F('Red eye in a newborn: count the days', '- Hours after birth: chemical, from drops. Starts within 6 to 8 hours, gone in 48 to 96.\n- Day 2 to 5: gonococcus. Tight lids, streaming pus. Ceftriaxone 25 to 50 mg/kg once IV or IM, 250 mg at most. With high bilirubin or IV calcium, use cefotaxime where it can be had.\n- Day 5 to 12: chlamydia. Erythromycin by mouth 50 mg/kg a day in 4 doses for 14 days; about 80% are cured by one course. Watch for pyloric stenosis ([[child-vomiting]]) and for pneumonia, which came in about 15% of exposed babies.\n- Blisters or a sick baby: herpes. Acyclovir 20 mg/kg IV every 8 hours and a full work-up ([[infant-fever]]).\nDrops alone never treat gonococcus or chlamydia. Test and treat the mother and partners.', ['cdcgon', 'cdcchl', 'msdnewborn', 'acv']),
    F('Contact lens and corneal ulcer', 'Lens wear is the most common risk: 19 to 42% of culture-proven infections. A white spot, stain uptake in the same place, pain, low vision.\n- Lens out and kept for culture. No patch.\n- Scrape and culture when over 2 mm, deep, or sight threatening.\n- With an open surface and cells in the chamber: fluoroquinolone drops every hour around the clock.\n- Large ulcers: strong tobramycin 15 mg/mL and vancomycin 25 to 50 mg/mL from a compounding pharmacy, in turn every hour.\n- Steroid only later, from the eye doctor, and never with fungus or Acanthamoeba.\n- Same-day eye doctor, then every day until it turns.', ['ulcer']),
    F('Iritis and scleritis', '- Iritis: deep ache, light pain, ring of redness, small or irregular pupil, normal or low pressure. Cells in the chamber need a slit lamp. Think of joint, bowel and lung disease; in children, juvenile arthritis can inflame a white, painless eye.\n- Scleritis: boring pain, worse at night, a violet patch, sore to touch. Often with rheumatoid disease.\n- Both: eye doctor within a day. The eye doctor starts the steroid.', ['aafppain', 'aafpconj']),
    F('Acute angle closure: recognize', 'The iris seals the drain and pressure climbs within hours, usually to 40 to 80 mmHg.\n- Severe pain, colored halos, fog, headache, nausea, vomiting.\n- Hazy cornea, red ring, fixed mid-wide pupil.\n- Who: older, long-sighted, female, Asian descent, short eye.\n- Triggers: dark room, widening drops, anticholinergics, sulfonamides.\nIt gets sent to CT as [[headache]] or to surgery as belly trouble. Look at the eyes of every older adult who vomits.', ['msdangle', 'ppp', 'aafppain']),
    F('Acute angle closure: treat', 'Give together, then call the eye doctor again:\n- Timolol 0.5%, 1 drop every 30 minutes, 2 doses. Works from about 20 minutes.\n- Brimonidine 0.15 or 0.2%, 1 drop every 15 minutes, 2 doses.\n- Acetazolamide 500 mg by mouth, IV if vomiting, then 250 mg every 6 hours. Works from about 90 minutes. Avoid in sickle cell disease and marked kidney or liver failure. Child: 5 to 10 mg/kg IV every 6 hours.\n- Pilocarpine 2 to 4%, 1 drop every 15 minutes, 2 doses, once pressure is under 40 to 50. Above that the pupil muscle cannot respond.\n- Still high: IV mannitol, with the eye doctor.\nCure: a laser hole in the iris as soon as the cornea clears, in both eyes. One manual puts the fellow eye’s risk at 80%.', ['msdangle', 'aaoangle', 'acz', 'ppp'], { varies: true }),
    F('Zoster of the eye', 'Shingles of the forehead involves the eye itself in half of patients.\n- Hutchinson sign: a blister on the tip, side or root of the nose. It raises the risk about threefold, yet up to 30% without it still have eye disease.\n- Adult: valacyclovir 1 g three times a day for 7 days, or acyclovir 800 mg five times a day for 7 to 10 days, or famciclovir 500 mg three times a day.\n- Eye doctor within a day; the same day with pain, low vision or red eye.\n- A year of valacyclovir 1 g a day missed its main goal at 12 months (28 v 33%, hazard ratio 0.77, 95% CI 0.56 to 1.05) and helped at 18 months (0.73, 0.55 to 0.97).', ['msdzoster', 'wikizoster', 'aaozoster', 'valtrex', 'zeds'], { updated: 'Updated 2025' }),
    F('Swollen lid: in front of or behind the septum', '- Preseptal: red, puffy, sore lid; the eye moves freely, sees well and does not bulge.\n- Orbital: painful or limited movement, bulging, chemosis, dull vision, RAPD. Fever is usual. Most come from the sinuses.\n- Stages: lid; orbit; abscess under the bone lining; abscess in the orbit; clot in the cavernous sinus.\nCT with contrast now for: a toxic child, poor vision or RAPD, brain signs, or an eye you cannot examine. Without these, Canadian guidance accepts IV drugs and a CT at 24 to 36 hours if no better. Many US centers scan at the door.', ['cps', 'vumc'], { varies: true }),
    F('Swollen lid: drugs for a child', '- Preseptal, 5 to 7 days by mouth. Wound or bite: cephalexin 20 mg/kg every 8 hours (1 g at most). No wound: amoxicillin-clavulanate 45 mg/kg every 12 hours (2 g at most).\n- Orbital, 10 to 14 days, first IV: ampicillin-sulbactam 75 mg/kg of ampicillin every 6 hours (2 g at most).\n- Spread to the head: vancomycin, ceftriaxone 50 mg/kg every 12 hours (2 g) and metronidazole 10 mg/kg every 8 hours (500 mg).\n- Surgeon: vision at risk or an abscess over 1 cm. Most small ones settle without a knife.\nPreseptal goes home with a recheck in 24 to 48 hours. Orbital is admitted.', ['vumc', 'cps'], { varies: true, updated: 'Updated 2026' }),
  ],
  traps: [
    'Calling it pink eye without a vision test and a look at the pupil.',
    'Sending an older adult with vomiting and headache for CT without looking at the eye.',
    'Pilocarpine first at 65 mmHg: the starved pupil muscle cannot answer.',
    'Drops alone for a 4-day-old with pus: gonococcus can pierce the cornea.',
    'Trusting “no Hutchinson sign” to clear the eye in forehead shingles.',
    'Writing “eyes not examined, lids swollen shut”. Use lid retractors or call someone who can.',
  ],
};
const redQ: Question[] = [
  Q('red-eye', 1, 'A 71-year-old woman vomits and holds her head. The right eye is red with a steamy cornea and a 6 mm pupil that does not react. Pressure is 58 mmHg. Which drug should wait?', ['Timolol 0.5% drops', 'Pilocarpine 2% drops', 'Acetazolamide 500 mg IV', 'Brimonidine 0.2% drops'], 1, 'Above 40 to 50 mmHg the pupil muscle is starved of blood and cannot respond to pilocarpine, so it comes later. Timolol, brimonidine and acetazolamide cut fluid production at any pressure. She needs them at once, and IV because she vomits.', ['msdangle', 'aaoangle']),
  Q('red-eye', 2, 'A 4-day-old boy has lids swollen tight and pus that wells up after each wipe. He feeds well, temperature 37.1 °C. Weight 3.4 kg, no jaundice. What is the treatment?', ['Erythromycin ointment to both eyes for 7 days', 'Trimethoprim-polymyxin drops every 3 hours', 'Oral erythromycin 50 mg/kg a day for 14 days', 'Ceftriaxone 25 to 50 mg/kg once, IV or IM'], 3, 'Day 2 to 5 with streaming pus is gonococcus until culture says otherwise, and one systemic dose of ceftriaxone, 250 mg at most, treats it. Ointment and drops do not reach the infection. Oral erythromycin is for chlamydia, which tends to start on day 5 to 12.', ['cdcgon', 'cdcchl']),
  Q('red-eye', 3, 'A 24-year-old who sleeps in contact lenses has severe pain and vision of 20/100. A 3 mm white spot on the cornea takes up stain. What is right?', ['Hourly fluoroquinolone drops after scraping, eye doctor today', 'Erythromycin ointment, an eye patch and a clinic visit in 3 days', 'Prednisolone drops four times a day', 'Tetracaine drops for 24 hours, then recheck'], 0, 'This is a corneal ulcer over 2 mm: culture it, then drops every hour around the clock. A patch warms the germs, steroid first can melt the cornea, and take-home numbing drops are only for simple abrasions.', ['ulcer', 'acepabr']),
  Q('red-eye', 4, 'A 7-year-old girl, 22 kg, has a red swollen lid after 10 days of thick nasal discharge. She cries when looking left, the eye bulges 3 mm, vision is 20/100 and the pupil widens when the light swings to it. Next step?', ['Oral cephalexin and review in 24 hours', 'IV drugs, and a CT only if she is no better in 36 hours', 'IV drugs, contrast CT now, eye and ENT surgeons', 'Lumbar puncture first'], 2, 'Poor vision and an RAPD mean the optic nerve is being pressed. That ends any wait-and-scan plan. Waiting 24 to 36 hours is an option only when no danger sign exists. Oral drugs are for infection in front of the septum.', ['cps', 'vumc']),
  Q('red-eye', 5, 'A 66-year-old man has forehead shingles for 2 days. The nose is spared, the eye is white, vision 20/20. Which statement is true?', ['With no nose blister he needs no eye exam during this illness', 'Up to 30% without a nose blister still get eye disease', 'Antivirals start only if the eye turns red', 'Topical acyclovir alone is enough'], 1, 'The nose-tip sign raises the risk about threefold but its absence does not clear the eye. He starts valacyclovir 1 g three times a day now and sees an eye doctor within a day. Creams do not replace tablets.', ['aaozoster', 'msdzoster', 'valtrex']),
  Q('red-eye', 6, 'A 30-year-old with morning back stiffness has a deep ache in the left eye. There is a ring of redness around the cornea, the left pupil is 1.5 mm smaller, and light in the right eye hurts the left. Best label?', ['Iritis', 'Viral conjunctivitis', 'Allergic conjunctivitis', 'Acute angle closure'], 0, 'Pain when the pupil narrows, even from light in the other eye, plus a smaller pupil in the red eye points inside the eye. Conjunctivitis leaves the pupil alone. Angle closure gives a mid-wide fixed pupil and a hazy cornea.', ['aafpconj', 'aafppain']),
  Q('red-eye', 7, 'A 5-year-old has sticky yellow eyes since this morning, plays, sees well, cornea clear. The parents ask whether drops are a must. What do you say?', ['Yes: without them the cornea scars', 'No: drops do nothing at all for a bacterial infection', 'Yes, and he needs oral antibiotics as well', 'They speed the cure; a script to hold is fair'], 3, 'Drops raise clinical cure by 26% over placebo, so they help but are not vital. A script to fill if no better halves antibiotic use with similar comfort. Scarring is not a feature of plain conjunctivitis, and tablets are not needed.', ['aafpconj']),
];
const redC = C('red-eye', [
  ['The three vital signs of the eye', 'Vision, pupils, pressure.'],
  ['Normal eye pressure', '8 to 21 mmHg.'],
  ['Ciliary flush', 'A red ring hugging the cornea: disease of cornea, iris or pressure, not simple conjunctivitis.'],
  ['True photophobia', 'Pain when the pupil narrows, even with light in the other eye. Think iritis.'],
  ['Angle closure: signs', 'Hazy cornea, fixed mid-wide pupil, red ring, halos, vomiting, pressure usually 40 to 80 mmHg.'],
  ['Angle closure: first three drugs', 'Timolol 0.5% drop, brimonidine 0.2% drop, acetazolamide 500 mg by mouth or IV.'],
  ['Why pilocarpine waits', 'Above 40 to 50 mmHg the pupil muscle has no blood supply and does not respond.'],
  ['Newborn eye pus by day', 'Hours: chemical. Day 2 to 5: gonococcus. Day 5 to 12: chlamydia. Any day with blisters: herpes.'],
  ['Hutchinson sign', 'Zoster blister on tip, side or root of the nose: about three times the risk of eye disease.'],
  ['Orbital, not preseptal', 'Painful or limited eye movement, bulging, chemosis, low vision, RAPD.'],
]);
const redCases: CaseFile[] = [
  { id: 'case-red-eye-1', topic: 'red-eye', title: 'The stomach bug at the opera', setting: 'Community ED, 11 pm. Mrs. Okafor, 69, dark brown skin, brought for vomiting and headache since the second act.', src: ['ey-msdangle', 'ey-aaoangle', 'ey-ppp'], takeaway: 'Older adult, headache, vomiting: look at both eyes before you order the CT.',
    steps: [
      { prompt: 'Triage wrote “gastroenteritis, headache”. She keeps the left eye shut and says lamps have rainbow rings.', data: data([['BP', '168/92', 'high'], ['HR', '88'], ['Temp', '36.8 °C'], ['Abdomen', 'soft']]), choices: [
        no('CT head for a new headache at 69', 'It may come later. Rainbow rings and one shut eye tell you where to look first, and it costs ten seconds.'),
        yes('Open the eye, test vision and pupils', 'Right. The left eye counts fingers only, the cornea is steamy and the pupil sits at 6 mm, fixed.'),
        no('Ondansetron, fluids, and a recheck in one hour', 'The vomiting settles and the optic nerve goes on dying.'),
      ] },
      { prompt: 'You measure the pressure.', data: data([['Right eye', '17 mmHg'], ['Left eye', '61 mmHg', 'high'], ['Sickle cell disease', 'no'], ['Asthma', 'no'], ['Creatinine', '0.9 mg/dL']]), choices: [
        yes('Timolol, brimonidine, acetazolamide IV', 'Right. All three cut fluid production. IV because she vomits. Call the eye doctor at the same time.'),
        no('Pilocarpine drops every 15 minutes, on their own', 'At 61 mmHg the pupil muscle cannot respond. It waits until the pressure is under 40 to 50.'),
        no('A widening drop for a better view', 'That can shut the drain harder.'),
      ] },
      { prompt: 'After 40 minutes the pressure is 52 mmHg. The nurse asks whether treatment has failed.', choices: [
        no('Yes: repeat the full acetazolamide dose now', 'It has not had time. Its effect starts at about 90 minutes and peaks at 2 to 3 hours.'),
        no('Yes: send her for surgery tonight', 'Too early. The slow drug has not yet begun to work.'),
        yes('No: timolol works first, acetazolamide later', 'Right. Timolol starts at about 20 minutes, acetazolamide at about 90. Recheck, and plan mannitol with the eye doctor if it stalls.'),
      ] },
      { prompt: 'Three hours later: 28 mmHg, cornea clear, pain 2 of 10. She wants to go home.', choices: [
        no('Home on timolol, clinic in 2 weeks', 'The iris still seals the drain. The attack can return tonight.'),
        yes('Laser iridotomy now, then the right eye too', 'Right. The hole is the cure, and the fellow eye has the same narrow angle.'),
        no('Home, with advice to avoid dark rooms and cold remedies', 'Advice does not open a drain.'),
      ] },
    ] },
  { id: 'case-red-eye-2', topic: 'red-eye', title: 'The lid that hid an eye', setting: 'Children’s ED. Mateo, 6 years, 21 kg, medium brown skin. Cold for 9 days, left lid swollen shut since last night.', src: ['ey-cps', 'ey-vumc'], takeaway: 'Lift the lid. Movement, bulge, vision and pupil decide, not the size of the swelling.',
    steps: [
      { prompt: 'He is tired, 39.1 °C. The lid is dusky red and tight. On brown skin the redness is subtle, so you compare warmth with the other side. The note from urgent care says “preseptal, unable to see eye”.', choices: [
        no('Accept it and start amoxicillin-clavulanate', 'Nobody has seen the eye. The label is a guess.'),
        yes('Have the lids held open and examine the eye', 'Right. With drops for comfort and a second pair of hands you can see enough in a minute.'),
        no('Take a blood culture and decide when the result is back', 'It takes a day and rarely grows.'),
      ] },
      { prompt: 'The eye bulges, the white is swollen, and he cries when he looks up and in. He reads 20/30. Pupils are equal with no RAPD.', data: data([['WBC', '19.4 K/µL', 'high'], ['CRP', '148 mg/L', 'high']]), choices: [
        yes('Orbital cellulitis: admit, IV treatment', 'Right. Painful, limited movement and a bulge place it behind the septum.'),
        no('Severe preseptal cellulitis: IV dose, then home', 'Preseptal infection does not limit movement or push the eye forward.'),
        no('Allergic swelling: an antihistamine by mouth and home', 'Allergy itches. It does not cause fever and a bulge.'),
      ] },
      { prompt: 'Which first IV order fits 21 kg and full vaccination?', choices: [
        no('Cephalexin 420 mg IV every 8 hours', 'Cephalexin is an oral drug for infected skin wounds.'),
        no('Ampicillin-sulbactam 3,150 mg of ampicillin every 6 hours', 'That is 150 mg/kg, twice the dose and above the 2 g limit.'),
        yes('Ampicillin-sulbactam 1,575 mg of ampicillin every 6 h', 'Right: 75 mg/kg x 21 kg, under the 2 g limit.'),
      ] },
      { prompt: 'CT shows a 6 mm collection along the inner wall. Ten hours later the nurse calls: he now reads 20/100 and the pupil widens when the light swings to it.', data: data([['Vision', '20/100', 'low'], ['Swinging light', 'RAPD left', 'high']]), choices: [
        yes('Emergency surgery call: the nerve is failing', 'Right. The size did not matter, the change did. This is why vision and pupil are checked around the clock.'),
        no('Add vancomycin and examine the eye again in the morning', 'Drug changes do not take pressure off a nerve within hours.'),
        no('A collection under 1 cm never needs surgery', 'Size is one criterion. Failing vision overrides it.'),
      ] },
    ] },
];

/* ───────────── sudden loss of vision */
const loss: Topic = {
  id: 'vision-loss', name: 'Sudden loss of vision', short: 'Vision loss', pillar: 'face', hue: 255, icon: 'Brain',
  oneLiner: 'One eye or both, pain or none, seconds or days: four answers place the lesion.',
  bigIdeas: [
    'Cover one eye, then the other. One eye lost: the eye or its nerve. Both lose the same side: the brain.',
    'Seconds mean a vessel. Hours with flashes mean the retina. Days with pain on movement mean the nerve.',
    'A blocked retinal artery is a stroke. Work it up as one, tonight.',
    'An RAPD proves disease of retina or optic nerve. A cataract or a drop of blood in the gel does not cause it.',
    'Age 50 or over: ask about headache, jaw and scalp. Giant cell arteritis takes the second eye next.',
    'When you cannot see in, use ultrasound.',
  ],
  tools: ['through-their-eyes', 'fundus-reader', 'eye-probe'],
  facts: [
    F('Words to know', '- RAPD: relative afferent pupillary defect. Swing a light from eye to eye: the pupil of the sick eye widens when the light reaches it.\n- Scotoma: a blind patch.\n- Homonymous: the same side of the field in both eyes.\n- Amaurosis fugax: vision of one eye goes dark for minutes and comes back.\n- Macula: the center of the retina, used for reading.\n- Papilledema: swollen discs from high pressure in the skull.\n- Pinhole: a small hole that sharpens blur from a need for glasses. No gain: suspect disease.', ['fields', 'iih', 'msdon']),
    F('Place the lesion by the field', '- One eye, center gone: macula or optic nerve.\n- One eye, half gone with a flat edge: circulation of the nerve or a branch vessel.\n- One eye, curtain: retina.\n- Outer halves of both eyes: the crossing (chiasm), often a mass.\n- Same side in both eyes: tract, radiation or cortex, opposite the loss. A stroke until imaged: [[stroke]].\nPatients report the lost side as the lost eye. Test each eye by itself.', ['fields']),
    F('The four-minute exam', '1. Vision, each eye, with a pinhole.\n2. Swinging light.\n3. Fields by finger, each eye.\n4. Red color: washed out in one eye points to the nerve.\n5. Look in: red reflex, disc, vessels.\n6. Pressure, if the eye is red or painful.\n7. Ultrasound when the view is dark.\nThen the pulse for atrial fibrillation, blood pressure and glucose.', ['fields', 'msdon', 'pocus']),
    F('Central retinal artery occlusion: a stroke', 'Painless loss in seconds, RAPD, pale retina, cherry-red spot. Rare: 1.9 per 100,000 person-years.\n- About 30% have a fresh brain infarct at the same time.\n- In monkeys there was no damage under 97 minutes, and it was severe and lasting at 240 minutes.\n- Untreated, 17.7% regained useful vision (70 of 396). With eye massage, tapping the chamber and the like: 7.4%. The statement calls none of these better than placebo.\n- Do: stroke call, brain and vessel imaging, ECG and rhythm monitor, glucose, lipids; ESR, CRP and platelets from age 50.', ['aha']),
    F('Thrombolysis for the eye: what the trials show', '- TenCRAOS (2026), 78 adults within 4.5 hours: vision recovered in 20% on tenecteplase 0.25 mg/kg and 24% on aspirin 300 mg. Difference -3.7 points (95% CI -22.0 to 14.7). One fatal brain bleed with tenecteplase.\n- THEIA (2025), within 4.5 hours: 66% on alteplase and 48% on aspirin improved, not significant.\nThe 2021 US statement still left room for alteplase within 4.5 hours after a talk about risk. Since these trials it is no routine treatment; transfer for a stroke work-up is. Ask the stroke center for its current rule or a trial.', ['tencraos', 'theia', 'aha'], { varies: true, updated: 'Updated 2026' }),
    F('Retinal vein occlusion', 'Painless blur over hours, often seen on waking. The back of the eye shows flame-shaped blood in all quarters with wide, winding veins and a swollen disc.\n- Causes to check: high blood pressure, diabetes, glaucoma; clotting disorders in the young.\n- Eye doctor within a day or so. Injections into the eye treat swelling of the macula.\n- Late danger: new vessels that close the drain and raise the pressure in the months after.', ['crvo']),
    F('Flashes, floaters and the torn retina', 'The gel shrinks with age and pulls away. About 14% of acute vitreous detachments come with a retinal tear.\n- Likelihood ratios for a tear: vision felt to be worse 5.0 (95% CI 3.1 to 8.1), blood in the gel 10 (5.1 to 20), pigment in the gel 44 (2.3 to 852).\n- Field defect: eye doctor the same day.\n- Worse vision, blood or pigment: within 24 hours.\n- None of these: within a week.\n- Clear exam: look again at about 6 weeks. New tears appear in 2 to 3.4%.', ['cmaj', 'aaopvd']),
    F('Retinal detachment', 'Fluid slips through a tear and lifts the retina off its blood supply. The patient sees a curtain that grows from the side opposite the tear.\n- Center still sharp (macula on): the eye surgeon hears about it now, since surgery aims to save the center.\n- Nothing by mouth, no pressure on the eye.\n- Risks: short sight, past eye surgery, injury, family history. In a child think of injury, premature birth and connective tissue disease.', ['cmaj', 'aaopvd']),
    F('Ultrasound: how well it does', 'Emergency clinicians, 9 studies, 1,189 eyes:\n- Retinal detachment: sensitivity 94% (95% CI 88 to 97), specificity 94% (85 to 98).\n- Vitreous hemorrhage: 90% (65 to 98) and 92% (75 to 98).\n- Vitreous detachment: 67% (51 to 81) and 89% (53 to 98).\n- Lens dislocation: 97% and 99%, two studies.\nA detached retina is thick, folded and tied to the disc. A detached gel is thin, sways and is not tied. Nerve sheath over 5 mm, read 3 mm behind the eye, hints at high skull pressure; studies used 4.8 to 5.9 mm.\nNever scan an eye that may be open.', ['pocus', 'pocusrev']),
    F('Optic neuritis', 'Under 50, over days, pain on moving the eye, colors washed out, RAPD. In two thirds the disc looks normal.\n- MRI of brain and orbits with contrast.\n- High-dose methylprednisolone speeds recovery; the dose for adults is set with neurology. Low-dose prednisone alone does not help vision.\n- Children: under 10 years, 72% have both eyes involved; from 10 up, 70% have one. The disc is swollen in 46 to 69%. Methylprednisolone 30 mg/kg IV a day, 1 g at most, for 3 to 5 days.\n- Both eyes, severe loss, or a leg or bladder problem: test for aquaporin-4 and MOG antibodies.', ['msdon', 'pedon']),
    F('Giant cell arteritis in one line of action', 'Age 50 or over with vision loss, even brief: ask about new headache, scalp soreness, jaw pain on chewing, shoulder ache. Send ESR, CRP and platelets.\n- With visual symptoms: methylprednisolone 500 to 1,000 mg IV a day for 3 to 5 days, starting before the biopsy.\nThe full story is in [[headache]].', ['gca', 'aha']),
    F('Both eyes, headache, normal pupils', '- Papilledema with sharp early vision: brain imaging that includes the veins, then a tap with opening pressure. High is 250 mm CSF or over in adults and 280 in children (250 if neither sedated nor obese).\n- Very high blood pressure or late pregnancy: brain swelling at the back can blind both sides for hours ([[late-pregnancy]]).\n- Outer fields lost with thunderclap headache: bleeding into a pituitary tumor.\n- Methanol and other poisons can blind both eyes: [[poisoning]].', ['iih', 'fields']),
    F('When nothing fits: functional loss', 'Children around school age and adults under stress can lose sight without disease. Signs that say so kindly:\n- No RAPD in “one-eyed” blindness.\n- The eyes follow a moving mirror or a striped tape.\n- The field stays a tube at 1 and at 2 meters.\nTell the family that the eyes are healthy and vision will return. Ask a child about school, home and safety. An eye doctor still sees every case, since a real cause can hide beside it.', ['fields', 'pedon']),
  ],
  traps: [
    'Taking “I lost my left eye” at face value. Cover each eye: it may be the left field.',
    'Sending a retinal artery block to an eye clinic next week instead of the stroke team tonight.',
    'Reading a normal disc as proof against optic neuritis.',
    'Missing a vitreous detachment on ultrasound because the gain was low.',
    'Waiting for the biopsy before steroid in suspected giant cell arteritis.',
    'Calling loss functional before the swinging light, the fields and a look inside.',
  ],
};
const lossQ: Question[] = [
  Q('vision-loss', 1, 'A 74-year-old man lost the sight of his right eye in seconds, 2 hours ago, no pain. He sees hand motion, has an RAPD and a cherry-red spot. ECG: atrial fibrillation. What comes next?', ['Eye massage now and an eye clinic in the morning', 'Stroke call with brain and vessel imaging', 'Prednisone 60 mg and discharge', 'Routine eye clinic referral within a week'], 1, 'A central retinal artery block is a stroke of the eye, and about 30% have a brain infarct at the same time. Massage and other old measures did no better than nature in pooled data: 7.4% against 17.7%. Steroid is for suspected giant cell arteritis.', ['aha']),
  Q('vision-loss', 2, 'The family of a patient with a 3-hour-old central retinal artery block asks about a clot-busting drug. What did the 2026 trial of tenecteplase find?', ['Vision recovered twice as often as with aspirin', 'Benefit only after 4.5 hours', 'Vision recovered in 20% against 24% on aspirin', 'Better vision, no bleeding'], 2, 'TenCRAOS randomized 78 patients within 4.5 hours: 8 of 40 recovered on tenecteplase and 9 of 38 on aspirin, a difference of -3.7 points (95% CI -22.0 to 14.7), with one fatal brain bleed. The interval is wide, but the trial gives no reason for routine use.', ['tencraos']),
  Q('vision-loss', 3, 'A 58-year-old has flashes and new floaters in one eye since yesterday. Vision seems dimmer to her, 20/40, fields full. When should an eye doctor see her?', ['Within 24 hours', 'Within a week', 'At 6 weeks', 'Only if a curtain appears'], 0, 'Vision that feels worse carries a likelihood ratio of 5 for a torn retina, so she is seen within 24 hours. A week is for flashes and floaters without field loss, dimming, blood or pigment. A curtain means the retina is already off and needs the same day.', ['cmaj']),
  Q('vision-loss', 4, 'On ultrasound of a dark eye you see a thin, faint line that sways far and crosses in front of the disc without touching it. What is it?', ['Retinal detachment', 'Lens dislocation', 'Swollen nerve sheath', 'Vitreous detachment'], 3, 'A detached gel is thin, mobile and free of the disc. A detached retina is thicker and stays tied to the disc. The probe finds gel detachment in only 67%, so a negative scan does not rule it out.', ['pocus', 'pocusrev']),
  Q('vision-loss', 5, 'A 27-year-old woman has lost central vision in the left eye over 4 days. Moving the eye hurts, red looks brown, there is an RAPD and the disc looks normal. What is the best test?', ['CT of the head without contrast', 'Temporal artery biopsy', 'MRI of brain and orbits with contrast', 'No test: a normal disc rules out nerve disease'], 2, 'This is optic neuritis. In two thirds the inflammation sits behind the eye and the disc looks normal. MRI with contrast shows the nerve and the brain lesions that predict multiple sclerosis. Biopsy is for giant cell arteritis, past age 50.', ['msdon']),
  Q('vision-loss', 6, 'An 8-year-old, 26 kg, has lost vision in both eyes over 3 days with swollen discs and pain on eye movement. MRI shows both optic nerves enhancing. What is the steroid dose?', ['Prednisone 0.5 mg/kg by mouth', 'Methylprednisolone 780 mg IV a day', 'Methylprednisolone 2,600 mg IV a day', 'Dexamethasone 4 mg once'], 1, 'The dose is 30 mg/kg, here 780 mg, once a day for 3 to 5 days with 1 g as the ceiling. Both eyes at once is the usual pattern under 10 years. Low-dose oral steroid alone does not help vision, and 2,600 mg is 100 mg/kg.', ['pedon', 'msdon']),
  Q('vision-loss', 7, 'A driver keeps clipping the left side of parked cars and says “my left eye is failing”. Each eye by itself misses fingers on the left. Pupils are normal. Where is the lesion?', ['Left retina', 'Left optic nerve', 'Optic chiasm', 'Right side of the brain'], 3, 'The same side lost in both eyes puts the lesion behind the crossing, on the opposite side. Retina or nerve disease would spare the other eye and cause an RAPD. The chiasm takes the outer half of each field.', ['fields']),
];
const lossC = C('vision-loss', [
  ['RAPD', 'The pupil widens when the light swings to it: disease of that retina or optic nerve.'],
  ['Same side lost in both eyes', 'Lesion behind the chiasm on the opposite side. Stroke call if sudden.'],
  ['Cherry-red spot', 'Pale, starved retina around a thin center that shows the red layer behind: central retinal artery block.'],
  ['Stroke risk with a retinal artery block', 'About 30% have a brain infarct at the same time.'],
  ['TenCRAOS 2026', 'Tenecteplase 20% v aspirin 24% recovery within 4.5 hours, one fatal brain bleed: no benefit shown.'],
  ['Floaters: who needs 24 hours', 'Vision worse, blood or pigment in the gel. Field loss: the same day.'],
  ['Tear at the time of gel detachment', 'About 14%. Look again at 6 weeks.'],
  ['Ultrasound: retina or gel', 'Retina: thick, folded, tied to the disc. Gel: thin, swaying, not tied.'],
  ['Optic neuritis, child dose', 'Methylprednisolone 30 mg/kg IV a day, 1 g at most, 3 to 5 days.'],
  ['Giant cell arteritis with visual symptoms', 'Methylprednisolone 500 to 1,000 mg IV a day, before the biopsy.'],
]);
const lossCases: CaseFile[] = [
  { id: 'case-vision-loss-1', topic: 'vision-loss', title: 'The light went out while shaving', setting: 'Regional ED, 7:50 am. Mr. Haddad, 72, olive skin. At 7:05 the right eye went dark in seconds.', src: ['ey-aha', 'ey-tencraos', 'ey-theia', 'ey-gca'], takeaway: 'Sudden painless loss in one eye is a stroke: same call, same scans, same night.',
    steps: [
      { prompt: 'No pain, no redness. He sees hand motion on the right, 20/25 on the left.', data: data([['BP', '176/94', 'high'], ['HR', '92, irregular', 'high'], ['Glucose', '118 mg/dL']]), choices: [
        no('Ask the eye clinic for a slot some time this afternoon', 'The eye is not the only thing at risk. Test the pupils before you phone.'),
        yes('Swinging light, then look at the back of the eye', 'Right. The right pupil widens to light. The retina is pale around a red dot.'),
        no('Eye drops for a red eye and review', 'The eye is white. Nothing on the surface explains this.'),
      ] },
      { prompt: 'You have a central retinal artery block 50 minutes old. Whom do you call first?', choices: [
        yes('The stroke team', 'Right. About 30% have a fresh brain infarct, and the source, here atrial fibrillation, can throw again.'),
        no('The optician who saw him last month', 'Old glasses records do not help here.'),
        no('Nobody yet: massage the eye for 30 minutes', 'Pooled results for the old measures were 7.4% recovery against 17.7% untreated.'),
      ] },
      { prompt: 'CT shows no bleed. The neurologist on the screen discusses tenecteplase. What do the trials say?', choices: [
        no('It doubles recovery, so give it at once', 'It did not: 20% against 24% on aspirin.'),
        no('It is proven to be harmful to the retina', 'No such finding. The harm was bleeding in the brain, one of them fatal.'),
        yes('No benefit shown, one fatal bleed, small trials', 'Right. TenCRAOS had 78 patients. THEIA leaned toward alteplase, 66% against 48%, without reaching significance. It is no routine treatment.'),
      ] },
      { prompt: 'He adds that his scalp has been sore when combing for 2 weeks. ESR 88 mm/h, CRP 74 mg/L.', data: data([['ESR', '88 mm/h', 'high'], ['CRP', '74 mg/L', 'high'], ['Platelets', '512 K/µL', 'high']]), choices: [
        no('Book a biopsy and give steroid only if it is positive', 'The other eye can go in the days you wait.'),
        yes('Methylprednisolone 1,000 mg IV now', 'Right. Suspected giant cell arteritis with visual loss: treat first, biopsy after. Atrial fibrillation does not exclude a second cause.'),
        no('Put it down to the stroke', 'A stroke does not make the scalp sore or raise platelets.'),
      ] },
    ] },
  { id: 'case-vision-loss-2', topic: 'vision-loss', title: 'She could not find the board', setting: 'Children’s ED. Lin, 9 years, 28 kg, light tan skin. Vision fading in both eyes for 2 days after a cold.', src: ['ey-pedon', 'ey-msdon', 'ey-fields', 'ey-iih'], takeaway: 'Under 10 years optic neuritis often takes both eyes. Equal pupils do not clear them.',
    steps: [
      { prompt: 'The teacher thinks she wants attention. She walks into the door frame. Each eye reads 20/200. Moving the eyes hurts.', choices: [
        no('Functional loss: reassure the family and discharge her', 'Pain on movement, bumping into things and a two-day slide do not fit. First look inside.'),
        yes('Pupils, color test and discs before any label', 'Right. Both pupils are slow, red looks gray and both discs are swollen.'),
        no('Glasses test next week', 'A need for glasses does not arrive in 2 days.'),
      ] },
      { prompt: 'The swinging light shows no RAPD. What does that mean here?', choices: [
        yes('Both nerves may be equally sick', 'Right. The test compares the two sides. Equal damage cancels out.'),
        no('The optic nerves are healthy', 'Slow pupils and swollen discs say the opposite.'),
        no('The lesion is in the cortex', 'Cortex lesions leave the pupils brisk and the discs flat.'),
      ] },
      { prompt: 'Swollen discs in both eyes. Which test comes first?', choices: [
        no('Lumbar puncture at once', 'With swollen discs, image first: a mass or a vein clot must be excluded.'),
        no('CT without contrast, home if normal', 'It misses the optic nerves and most vein clots.'),
        yes('MRI of brain, orbits and veins with contrast', 'Right. It shows enhancing nerves, brain lesions, a mass, or a clot. The spinal tap with opening pressure follows.'),
      ] },
      { prompt: 'Both nerves light up over a long stretch, the brain is normal, opening pressure 180 mm CSF.', data: data([['CSF cells', '14 per µL', 'high'], ['Opening pressure', '180 mm CSF']]), choices: [
        yes('Methylprednisolone 840 mg IV a day', 'Right: 30 mg/kg x 28 kg, 1 g at most, for 3 to 5 days. Send MOG and aquaporin-4 antibodies.'),
        no('Prednisone 10 mg by mouth a day for two weeks', 'Low-dose oral steroid alone does not improve vision.'),
        no('Acetazolamide for high skull pressure', '180 is normal. The limit in a child is 280, or 250 if neither sedated nor obese.'),
      ] },
    ] },
];

/* ───────────── eye injury */
const injury: Topic = {
  id: 'eye-injury', name: 'Eye injuries', short: 'Eye injury', pillar: 'face', hue: 30, icon: 'Zap',
  oneLiner: 'Chemical: water first. Open globe: shield and hands off. Tight orbit: release before the scan.',
  bigIdeas: [
    'Three injuries are measured in minutes: chemical burn, open globe, blood trapped behind the eye.',
    'Water goes on a chemical burn before the history, the chart and the doctor.',
    'If the globe may be open, nothing touches it: no pad, no probe, no pressure reading.',
    'Over 40 mmHg behind an intact globe: open the lid corner now, scan after.',
    'Metal on metal means a splinter inside the eye until CT is clean.',
    'A child with a white eye, vomiting and an eye that will not look up has a muscle in a trapdoor.',
  ],
  tools: ['wash-clock', 'orbit-pressure', 'stain-reader', 'trapdoor'],
  facts: [
    F('Words to know', '- Open globe: a full-thickness wound of cornea or sclera. Rupture: burst by a blunt blow. Laceration: cut by a sharp object.\n- Seidel sign: clear fluid streaming through green dye, a leak from inside.\n- Hyphema: blood in the front chamber.\n- Limbus: the border of cornea and white, home of the stem cells that renew the cornea.\n- Orbital compartment syndrome: pressure in the bony orbit that cuts off the retina’s blood.\n- Canthotomy and cantholysis: cutting the outer lid corner, then the cord that ties the lid to the bone.\n- Trapdoor fracture: a floor crack in a child that springs shut on the muscle.', ['openglobe', 'hyphema', 'ocs', 'trap', 'wikiburn']),
    F('Order of the first five minutes', '1. Chemical? Water now.\n2. Light, vision and pupil in each eye. Even “sees fingers” matters later.\n3. Peaked pupil, dark tissue in the white, collapsed or flooded chamber, leaking fluid: open globe. Shield and stop.\n4. Hard, bulging eye with failing vision: release.\n5. Only then movement, stain, pressure, lids, scan.\nHead and neck first when the mechanism is big: [[head-injury]].', ['msdburn', 'openglobe', 'ocs']),
    F('Chemical burn: wash', 'Any clean water will do: saline, sterile water, tap water.\n- At least 30 minutes, 1 to 2 L to begin; strong agents need many liters.\n- Numbing drops, then turn the lids and sweep the pockets, once an open globe is excluded.\n- Stop, wait at least 5 minutes, test the pocket with pH paper. Aim 7.0 to 7.2. Outside: wash again. Test again later for drift.\n- A child: wrap in a sheet, one helper holds the head, stream from the nose outward.', ['msdburn', 'wikiburn']),
    F('Chemical burn: why alkali is worse', 'Alkali (lye, lime, ammonia, wet cement) dissolves cell fat and sinks in fast. Acid clots the surface protein, which slows it. Hydrofluoric acid is the exception and goes deep.\n- Severity: haze of the cornea and how much of the limbus is white, that is, without vessels. A quiet white eye after lye can be the worst one.\n- Mild: erythromycin ointment and prednisolone acetate 1% drops, each four times a day, from the eye doctor’s plan.\n- Pressure can rise early or late: measure it once the globe is known to be whole.\n- Eye doctor the same day for all but trivial splashes.', ['wikiburn', 'msdburn']),
    F('Open globe: signs and first moves', 'A pupil drawn to a point is close to proof. Also: a soft eye, dark tissue in a wound, Seidel sign, total hyphema, loss of depth.\n- Hard shield resting on bone. A cut paper cup will do. No pad.\n- Do not press, measure pressure, scan with a probe, put in ointment or pull out an object.\n- Head up, nothing by mouth, pain relief, ondansetron 0.15 mg/kg IV (12 mg at most): straining squeezes the eye.\n- CT without contrast with thin cuts. It finds only 56 to 68% of open globes, so a normal scan does not clear a bad exam.', ['openglobe', 'iofb']),
    F('Open globe: antibiotics, tetanus, time', '- Vancomycin 15 mg/kg IV (1.5 g at most) plus ceftazidime 50 mg/kg IV (2 g at most). Many centers give 48 hours.\n- Adults, other option: moxifloxacin 400 mg a day. Usually avoided in children.\n- Tetanus vaccine if under 3 or unknown doses, or the last was 5 or more years ago. Add immune globulin if under 3 doses and the wound is dirty.\n- Repair within 24 hours. With metal inside, infection follows in about 6.5% overall and 3.7% when repaired and cleared within 24 hours.', ['openglobe', 'iofb', 'tetanus'], { varies: true }),
    F('Metal on metal', 'Hammering, grinding or drilling throws splinters fast enough to pierce the eye with little pain and near-normal vision.\n- The exam misses up to 55% of objects inside the eye.\n- CT without contrast finds up to 95%. No MRI until metal is excluded.\n- On the surface only: lift it off with a wet swab or a needle tip under magnification. Leave rust that sits deep or over the pupil to the eye doctor.', ['iofb', 'openglobe']),
    F('Corneal abrasion', 'Pain, tears, a patch that glows with stain. Upright fine lines in the upper cornea mean a bit under the lid: turn it.\n- Antibiotic drops or ointment, oral pain relief, no patch.\n- Contact lens wearer: no lens, cover Pseudomonas, eye doctor next day.\n- See again in a day or two if large, central or not better.\n- A crying baby with no cause: stain both eyes ([[crying-brue]]).', ['abrasion', 'ulcer'], { varies: true }),
    F('Numbing drops to take home', 'The 2024 US emergency medicine consensus, written with eye doctors, changed an old “never”.\n- Adults with a simple abrasion: tetracaine or proparacaine, 1 drop up to every 30 minutes, for 24 hours at most.\n- Give 1.5 to 2 mL in all and have the rest thrown away.\n- Not simple: older than 2 days, infected, foreign body still in, chemical or heat, herpes, recent eye surgery, large or deep.\n- Children and teens: advised against, for lack of evidence.\n- 1,524 patients in studies, no harm found. Relief: number needed to treat 1.2 in one trial.', ['acepabr'], { varies: true, updated: 'Updated 2024' }),
    F('Hyphema', 'Grade by the share of the chamber filled: 1 under a third, 2 a third to a half, 3 over half, 4 full. Cells without a level are grade 0.\n- Exclude an open globe first.\n- Shield, head up 45 degrees, quiet days, no aspirin or ibuprofen.\n- Second bleed: reports run from 3.5 to 38%, likely 5 to 10%, mostly in the first 5 days.\n- Sickle cell disease or trait: over 25 mmHg for more than 24 hours calls for surgery. Avoid acetazolamide and mannitol. Others: 50 mmHg or more for over 5 days.\n- Eye doctor the same day. Glaucoma can come years later.', ['hyphema']),
    F('Blood behind the eye', 'A closed cone, a bleed, and pressure passes that of the retinal artery. Bulging, hard orbit, tight lids, falling vision, RAPD, stiff eye.\n- Normal 8 to 21 mmHg. Over 30: emergency call. Over 40: decompress now.\n- Beyond 90 to 120 minutes of starved retina, lasting blindness is likely, yet late release still helps some: 73% were back to baseline in one series even beyond an hour.\n- CT must not delay it. Mannitol, acetazolamide and steroid do little.\n- The corner cut alone gives about 14 mmHg, freeing the lower cord as well about 30.\n- Do not cut if the globe is ruptured.', ['ocs']),
    F('Blowout fracture: adult and child', 'A blow raises pressure in the orbit and the thin floor gives way.\n- Adult: the floor shatters and stays open. Double vision on looking up, numb cheek, sunken eye later. CT; surgeon in clinic; no nose blowing.\n- Child: soft bone cracks and shuts on the lower muscle. The eye looks normal (“white-eyed”), will not look up, and trying brings pain, vomiting or a slow pulse.\n- In a series of 9 operated children, 5 vomited, 3 had a slow pulse, and CT clearly showed the caught muscle in 4.\n- Surgery as soon as possible, at best within 24 hours.', ['trap']),
    F('Lid wounds and later harm', 'Send to an eye surgeon: a cut through the lid edge, near the inner corner (the tear duct runs there), with fat showing (the septum is open and the globe may be too), or with a drooping lid.\n- Close other lid skin with fine stitches; glue must not run into the eye. See [[wound-repair]].\n- After any hard blow: a widened eye exam for a torn retina, and the warning signs of flashes, floaters and curtain ([[vision-loss]]).\n- A child with an eye injury and a story that does not fit: [[child-protection]].', ['openglobe', 'hyphema']),
  ],
  traps: [
    'Taking a history, or a vision test, before the water runs.',
    'Testing pH while the saline still drips: you read the saline.',
    'A soft pad on an open globe.',
    'Sending a rock-hard, blind eye to CT first.',
    'Calling a vomiting child with an eye blow “concussion” without asking for upgaze.',
    'Ordering MRI in a grinder before CT has excluded metal.',
  ],
};
const injuryQ: Question[] = [
  Q('eye-injury', 1, 'A 34-year-old splashed drain cleaner in both eyes 10 minutes ago. He walks in with eyes shut. What is the first act?', ['Vision test, then pH paper', 'Call the eye doctor for advice', 'Neutralize the lye with dilute vinegar first', 'Flood both eyes with any clean water'], 3, 'Lye sinks in within minutes, so water runs before the exam, and tap water will do. A vision test and calls come while it runs. Neutralizing adds a second chemical and heat.', ['msdburn', 'wikiburn']),
  Q('eye-injury', 2, 'After 40 minutes and 3 liters, the pH reads 7.1 as the drip stops. What now?', ['Done: discharge with ointment', 'Wait at least 5 minutes and test again', 'Run two more liters whatever the next pH shows', 'Start steroid drops and stop testing'], 1, 'Fresh saline on the surface can fake a good number, and alkali leaks back out of the cornea. Pause at least 5 minutes, test, and wash again if it is outside 7.0 to 7.2. The pH, not a fixed volume, ends the wash.', ['wikiburn', 'msdburn']),
  Q('eye-injury', 3, 'A 12-year-old, 40 kg, was hit by a dart. The pupil points toward the lower edge of the cornea and dark tissue shows there. Which order is right?', ['Hard shield, vancomycin 600 mg and ceftazidime 2 g IV', 'Eye pressure, then a soft pressure patch', 'Bedside ultrasound to look for a foreign body', 'Erythromycin ointment and clinic in the morning'], 0, 'A peaked pupil with tissue in the wound is an open globe. Vancomycin is 15 mg/kg (600 mg) and ceftazidime 50 mg/kg (2 g, the ceiling). Tonometry, a pad, a probe or ointment can push the contents out or get inside.', ['openglobe']),
  Q('eye-injury', 4, 'A woman of 80 on apixaban fell on her face. The left eye bulges and is hard as rock. Vision is light only, RAPD present, globe intact, pressure 57 mmHg. What next?', ['CT of the orbits to confirm the bleed', 'Reverse apixaban and recheck in an hour', 'Canthotomy and cantholysis now', 'IV mannitol and observe'], 2, 'Over 40 mmHg with an RAPD and an intact globe is an indication on its own. CT spends minutes the retina does not have. Reversal may be needed as well, and drugs that lower pressure do little inside a closed orbit.', ['ocs']),
  Q('eye-injury', 5, 'A 9-year-old took an elbow to the eye. The eye is white. He vomits, his pulse is 54, and the left eye stops at the midline when he looks up. CT reads “no displaced fracture”. What is right?', ['Trust the CT and send him home with ice', 'Clinic in 2 weeks when swelling is down', 'Concussion watch overnight, no eye consult', 'Surgeon now: trapped muscle, operate within a day'], 3, 'The exam makes the diagnosis: failed upgaze with vomiting and a slow pulse is a muscle caught in a floor that sprang shut. CT showed the caught muscle clearly in only 4 of 9 operated children in one series. Waiting two weeks suits an adult’s open fracture.', ['trap']),
  Q('eye-injury', 6, 'A 20-year-old with sickle cell trait has a grade 2 hyphema after a paintball hit. The globe is intact. Pressure is 34 mmHg. Which drug should you avoid?', ['Timolol drops', 'Acetazolamide', 'Acetaminophen', 'A widening drop'], 1, 'Acetazolamide makes the chamber fluid more acid, which favors sickling and blocks the drain further. Trait counts as much as disease here. Over 25 mmHg for more than 24 hours despite treatment means surgery.', ['hyphema']),
  Q('eye-injury', 7, 'A 38-year-old with a small fresh corneal abrasion from a branch asks for “the numbing drops”. No lens, no foreign body, clear cornea. What does the 2024 consensus allow?', ['Drops as needed for 24 hours, 2 mL at most', 'None: they always melt the cornea', 'A 7-day supply with ointment', 'Drops only with an eye patch'], 0, 'For a simple abrasion in an adult the panel accepts 1 drop up to every 30 minutes for 24 hours, 1.5 to 2 mL in total, the rest discarded. Studies in 1,524 patients found no harm. A week is outside the advice, and a patch adds nothing.', ['acepabr']),
];
const injuryC = C('eye-injury', [
  ['Chemical burn: when to stop washing', 'After at least 30 minutes, when pH is 7.0 to 7.2 five minutes or more after the water stops.'],
  ['Alkali or acid: which goes deeper', 'Alkali. Exception: hydrofluoric acid.'],
  ['Peaked pupil', 'Open globe: shield, no pressure, no probe, nothing by mouth, antibiotics, surgeon.'],
  ['Seidel sign', 'A dark stream through green dye: fluid leaking from inside the eye.'],
  ['Open globe antibiotics', 'Vancomycin 15 mg/kg (1.5 g at most) and ceftazidime 50 mg/kg (2 g at most) IV.'],
  ['CT and the open globe', 'Sensitivity only 56 to 68%. For metal inside the eye, up to 95%.'],
  ['When to release the orbit', 'Over 40 mmHg behind an intact globe, or RAPD with a hard orbit and failing vision. Before CT.'],
  ['White-eyed blowout', 'Child, normal-looking eye, no upgaze, vomiting or slow pulse: trapped muscle, surgery within about 24 hours.'],
  ['Hyphema and sickle cells', 'Over 25 mmHg for 24 hours: surgery. No acetazolamide, no mannitol.'],
  ['Upright scratches in the upper cornea', 'A foreign body under the upper lid: turn the lid.'],
]);
const injuryCases: CaseFile[] = [
  { id: 'case-eye-injury-1', topic: 'eye-injury', title: 'Wet cement at noon', setting: 'Freestanding ED. Dre, 26, dark brown skin, a mason. Wet cement flew under his glasses 15 minutes ago.', src: ['ey-msdburn', 'ey-wikiburn'], takeaway: 'Water first, lids swept, pH after a pause. Grit under the lid keeps burning.',
    steps: [
      { prompt: 'Both lids are clamped shut. A colleague holds the cement bag.', choices: [
        yes('Eyes under running tap water now', 'Right. Any clean water. Read the bag while it runs.'),
        no('Look up the product first', 'Lime is a strong alkali, but you do not need to know that to start.'),
        no('Measure vision for the record', 'It waits. Each minute sinks deeper.'),
      ] },
      { prompt: 'After 30 minutes and 2 liters by lid hooks and drip, you stop and wait 5 minutes.', data: data([['pH right', '7.2'], ['pH left', '8.6', 'high']]), choices: [
        no('Average is under 8: good enough', 'Each eye counts by itself.'),
        no('Add dilute acid to the left eye', 'Mixing chemicals makes heat and a second burn.'),
        yes('Turn the left upper lid and sweep it', 'Right. A paste of grit comes out on the wet swab. Then wash again.'),
      ] },
      { prompt: 'Another 30 minutes. Five minutes after the drip: pH 7.1 in both. The left cornea is hazy, and a third of its rim is white without vessels.', choices: [
        no('White rim means little inflammation, good news', 'It means dead vessels and lost stem cells. That is the bad sign.'),
        yes('Eye doctor today: haze and a white rim', 'Right. Corneal haze and loss of limbal vessels grade the burn and predict scarring.'),
        no('Home with ointment and a clinic visit next week', 'That suits a mild splash with a clear cornea and a pink rim.'),
      ] },
      { prompt: 'While waiting, what else do you do?', choices: [
        yes('Measure pressure and test pH once more', 'Right. The globe is intact, pressure can rise early, and pH can drift back up.'),
        no('Patch the left eye tightly', 'A patch hides change and traps any grit left behind.'),
        no('Give a bottle of numbing drops for home', 'The consensus excludes chemical injury.'),
      ] },
    ] },
  { id: 'case-eye-injury-2', topic: 'eye-injury', title: 'The concussion that would not look up', setting: 'Children’s urgent care. Noor, 8 years, 27 kg, light brown skin. A knee to the face at handball an hour ago.', src: ['ey-trap', 'ey-openglobe'], takeaway: 'Ask every child with an eye blow to look up. The pulse answers too.',
    steps: [
      { prompt: 'She vomited twice and lies still. GCS 15, no loss of consciousness. The right eye looks fine apart from a faint bruise.', data: data([['HR', '66', 'low'], ['BP', '98/60'], ['Vision', '20/20 both']]), choices: [
        no('Concussion: ondansetron, head advice, home', 'It may be true as well. You have not moved the eyes yet.'),
        yes('Test eye movement in all directions', 'Right. The right eye stops at the midline on upgaze, she cries out and the pulse falls to 48.'),
        no('CT head for vomiting twice', 'GCS 15 without other signs leaves room to finish the exam first.'),
      ] },
      { prompt: 'What explains the slow pulse?', choices: [
        no('Pressure on the brainstem', 'She is wide awake and the pulse falls only when she looks up.'),
        no('An athlete’s heart', 'It would not change with gaze.'),
        yes('A reflex from the trapped eye muscle', 'Right. Pull on the muscle slows the heart through the vagus nerve. Let her look straight ahead.'),
      ] },
      { prompt: 'CT report: “hairline crack of the right orbital floor, no displacement, no opacified sinus”.', choices: [
        yes('Call the surgeon: exam beats the report', 'Right. The floor sprang back. In one series CT showed the muscle clearly in 4 of 9 operated children.'),
        no('Undisplaced: clinic in 10 days', 'The muscle is starving in the crack now.'),
        no('Repeat CT tomorrow', 'It will show the same crack and one day of lost muscle.'),
      ] },
      { prompt: 'The surgeon is 90 minutes away. What do you arrange?', choices: [
        no('Exercises: look up ten times an hour', 'Each try pulls the muscle and slows the heart.'),
        no('Rebook her as the first case after the weekend', 'The advice is surgery as soon as possible, at best within 24 hours.'),
        yes('Transfer now, monitor on, nothing by mouth', 'Right. Add ondansetron 0.15 mg/kg, about 4 mg, pain relief, and a note on vision and pupils.'),
      ] },
    ] },
];

/** Turn the choices so the right one does not sit in the same place. */
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [red, loss, injury],
  questions: [...redQ, ...lossQ, ...injuryQ],
  flashcards: [...redC, ...lossC, ...injuryC],
  cases: [...redCases, ...lossCases, ...injuryCases].map(spread),
  notConfirmed: [
    'Eyes, corneal abrasion: no patch, antibiotic ointment, lens cover for Pseudomonas and the recheck time are standard teaching; the 2013 family medicine review was not read for this site. The rule on numbing drops was read in a summary that quotes the 2024 consensus.',
    'Eyes, central retinal vein occlusion: look, causes, injections and late glaucoma are standard teaching; no source was read.',
    'Eyes, angle closure: the 2025 American guideline was not read; doses come from the MSD Manual. The fellow-eye risk of 80% is printed there without a period or a source. Its mannitol dose is printed as mg/kg, an evident misprint, so no dose is shown.',
    'Eyes, acetazolamide for a child (5 to 10 mg/kg IV every 6 hours): the monograph prints no maximum; the tool stops at the adult 500 mg.',
    'Eyes, timolol in asthma or heart block and brimonidine in infants: cautions from general knowledge of the labels, not checked for this site.',
    'Eyes, THEIA: only a summary from the American College of Emergency Physicians was read, and it names two different cutoffs for improvement.',
    'Eyes, retinal artery statement 2021: numbers come from the official slide set, not the full paper.',
    'Eyes, conjunctivitis 2024 and painful eye 2026 reviews: abstract, introduction and one table were open. School return rules and days of contagion were not confirmed, so none are given.',
    'Eyes, optic neuritis in adults: the steroid dose was not confirmed, so none is given.',
    'Eyes, functional loss: the tube-shaped field, the mirror test and the school-age pattern are standard teaching, not read in a source.',
    'Eyes, herpes simplex of the cornea, silent uveitis in juvenile arthritis, wrapping a child for eye washing, lid wound referral list, lens dislocation in Marfan syndrome and no MRI before metal is excluded: standard teaching, not read in a source.',
    'Eyes, tools: pressure after drops, pressure per mL of blood and pH during washing are teaching curves. Thresholds, onset times and the drop after each cut are published.',
    'Eyes, orbital cellulitis doses come from one US children’s hospital (July 2026); local resistance changes the choice.',
  ],
};
