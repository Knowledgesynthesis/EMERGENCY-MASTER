import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Wounds, numbing, bites and pain relief.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `wd-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `wd-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `wd-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));
const yes = (text: string, feedback: string) => ({ text, correct: true, feedback });
const no = (text: string, feedback: string) => ({ text, feedback });
const K = (id: string, topic: string, title: string, setting: string, steps: CaseFile['steps'], takeaway: string, src: string[]): CaseFile => ({ id: `case-${id}`, topic, title, setting, steps, takeaway, src: src.map((s) => `wd-${s}`) });

const sources: Source[] = [
  S('lac', 'Forsch RT and others. Laceration repair: a practical approach. Am Fam Physician 2017', 2017, 'https://www.aafp.org/pubs/afp/issues/2017/0515/p628.html'),
  S('stitch', 'MSD Manual. How to repair a laceration with simple interrupted sutures', 2024, 'https://www.msdmanuals.com/professional/injuries-poisoning/how-to-care-for-wounds-and-lacerations/how-to-repair-a-laceration-with-simple-interrupted-sutures'),
  S('mattress', 'Zuber TJ. The mattress sutures: vertical, horizontal, and corner stitch. Am Fam Physician 2002', 2002, 'https://www.aafp.org/pubs/afp/issues/2002/1215/p2231.html'),
  S('quinn', 'Quinn JV and others. Traumatic lacerations: risks for infection and the golden period. Emerg Med J 2014', 2014, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3797169'),
  S('water', 'Fernandez R and others. Water for wound cleansing. Cochrane 2022', 2022, 'https://doi.org/10.1002/14651858.CD003861.pub4', 'abstract only'),
  S('gloves', 'Perelman VS and others. Sterile versus nonsterile gloves for uncomplicated lacerations. Ann Emerg Med 2004', 2004, 'https://doi.org/10.1016/j.annemergmed.2003.09.008', 'abstract only'),
  S('glue', 'Farion KJ and others. Tissue adhesives for traumatic lacerations in children and adults. Cochrane 2002, reissued 2008', 2008, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9006881'),
  S('hand', 'Quinn J and others. Suturing versus conservative management of lacerations of the hand. BMJ 2002', 2002, 'https://doi.org/10.1136/bmj.325.7359.299', 'abstract only'),
  S('tet', 'CDC. Clinical guidance for wound management to prevent tetanus, reviewed September 2026', 2026, 'https://www.cdc.gov/tetanus/hcp/clinical-guidance/'),
  S('tetvax', 'CDC. Tetanus vaccine recommendations', 2026, 'https://www.cdc.gov/tetanus/hcp/vaccine-recommendations/'),
  S('talan', 'Talan DA and others. Trimethoprim-sulfamethoxazole versus placebo for uncomplicated skin abscess. N Engl J Med 2016', 2016, 'https://doi.org/10.1056/NEJMoa1507476', 'abstract only'),
  S('loop', 'Ladde J and others. Loop drainage versus standard incision and drainage of skin abscesses. Acad Emerg Med 2020', 2020, 'https://doi.org/10.1111/acem.14106', 'abstract only'),
  S('lido', 'FDA label. Xylocaine (lidocaine) with and without epinephrine, 2024', 2024, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/006488s100lbl.pdf'),
  S('infil', 'Achar S, Kundu S and others. Infiltrative anesthesia in office practice. Am Fam Physician 2014', 2014, 'https://www.aafp.org/pubs/afp/issues/2014/0615/p956.html'),
  S('bupi', 'DailyMed. Bupivacaine hydrochloride injection label', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=02a845c3-4521-4926-e397-25ab536e7cf6'),
  S('aapd', 'American Academy of Pediatric Dentistry. Use of local anesthesia for pediatric dental patients', 2023, 'https://www.aapd.org/media/Policies_Guidelines/G_LocalAnesthesia.pdf'),
  S('acepped', 'ACEP pediatrics section. Lidocaine toxicity', 2020, 'https://acep.org/pediatrics/education/education-articles/lidocaine-toxicity'),
  S('last', 'Anesthesia Patient Safety Foundation. Peripheral nerve blocks, with the ASRA toxicity checklist, 2024', 2024, 'https://www.apsf.org/wp-content/uploads/newsletters/2024/3901/APSF3901-2024-2-a04-peripheral-nerve-blocks.pdf', 'reproduces the ASRA 2020 checklist, which was not read in its own journal'),
  S('lastrev', 'Weinberg GL. Local anesthetic systemic toxicity revisited: a paradigm in evolution. APSF Newsletter 2020', 2020, 'https://www.apsf.org/article/local-anesthetic-systemic-toxicity-last-revisited-a-paradigm-in-evolution/'),
  S('buffer', 'Cepeda MS and others. Adjusting the pH of lidocaine. Cochrane 2010, withdrawn 2015', 2015, 'https://doi.org/10.1002/14651858.CD006581.pub3', 'withdrawn over a sponsorship rule, not its data'),
  S('wrist', 'Nerve blocks: part I, upper extremity. Am Fam Physician 2020', 2020, 'https://www.aafp.org/afp/2020/0601/p654.html'),
  S('rcemfib', 'Royal College of Emergency Medicine. Fascia iliaca block in the emergency department, 2026 file', 2026, 'https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf'),
  S('rchfib', 'Royal Children’s Hospital Melbourne. Fascia iliaca block of the femoral nerve', 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/Fascia_iliaca_block_of_the_femoral_nerve/'),
  S('bites', 'Dog and cat bites: rapid evidence review. Am Fam Physician 2023', 2023, 'https://www.aafp.org/pubs/afp/issues/2023/1100/dog-cat-bites.html'),
  S('bitechild', 'Children’s Mercy Kansas City. Animal bites pathway: antibiotics', 2024, 'https://childrensmercy.org/health-care-providers/evidence-based-practice/cpgs-cpms-and-eras-pathways/animal-bites/antibiotics'),
  S('bitecoch', 'Medeiros I, Saconato H. Antibiotic prophylaxis for mammalian bites. Cochrane 2001', 2001, 'https://www.cochrane.org/CD001738', 'plain summary; searches end in 2000'),
  S('fight', 'Rehman and others. Fight bite with septic joint: case report and review. Cureus 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9701090'),
  S('pep', 'CDC. Rabies post-exposure prophylaxis, updated November 2026', 2026, 'https://www.cdc.gov/rabies/hcp/clinical-care/post-exposure-prophylaxis.html'),
  S('hrig', 'CDC. Rabies biologics, updated November 2026', 2026, 'https://cdc.gov/rabies/hcp/clinical-care/biologics.html'),
  S('flrab', 'Florida Department of Health. Management of human patients with possible rabies exposure', 2024, 'https://www.floridahealth.gov/diseases-and-conditions/rabies/_documents/5-management-of-human-patients-with-possible-rabies-exposure.pdf'),
  S('flmed', 'Florida Department of Health in Seminole County. Rabies exposure guidance for medical professionals 2026', 2026, 'https://seminole.floridahealth.gov/wp-content/uploads/sites/60/2026/02/Rabies-Exposure-Guidance-for-Medical-Professionals-2026.pdf'),
  S('ufrab', 'University of Florida Emerging Pathogens Institute. Rabies in Florida: what to know, July 2026', 2026, 'https://epi.ufl.edu/2026/07/07/rabies-in-florida-what-to-know/'),
  S('bat', 'Minnesota Department of Health. Rabies risk: human exposure to bats', 2024, 'https://health.state.mn.us/diseases/rabies/risk/humanbat.html'),
  S('bvirus', 'CDC. Patient care for B virus', 2025, 'https://www.cdc.gov/herpes-b-virus/hcp/clinical-care/index.html'),
  S('hivbite', 'CDC. Nonoccupational HIV post-exposure guidelines 2025, appendix A: exposure scenarios', 2025, 'https://cdc.gov/mmwr/volumes/74/rr/rr7401a1_AppendixA.htm'),
  S('hivpep', 'CDC. Antiretroviral postexposure prophylaxis after sexual, injection drug use, or other nonoccupational exposure to HIV. MMWR 2025', 2025, 'https://www.cdc.gov/mmwr/volumes/74/rr/rr7401a1.htm'),
  S('chang', 'Chang AK and others. A single dose of oral opioid and nonopioid analgesics for acute extremity pain. JAMA 2017', 2017, 'https://doi.org/10.1001/jama.2017.16190', 'abstract only'),
  S('motovket', 'Motov S and others. Intravenous ketorolac at three single-dose regimens. Ann Emerg Med 2017', 2017, 'https://doi.org/10.1016/j.annemergmed.2016.10.014', 'abstract only'),
  S('ketolabel', 'DailyMed. Ketorolac tromethamine injection label', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8accbb78-fc64-45d5-69b0-35c23a1d2a2e'),
  S('motovk', 'Motov S and others. Subdissociative ketamine versus morphine in the emergency department. Ann Emerg Med 2015', 2015, 'https://doi.org/10.1016/j.annemergmed.2015.03.004', 'abstract only'),
  S('vaket', 'US Department of Veterans Affairs. Ketamine for acute pain in the ED: criteria for use, 2024', 2024, 'https://www.va.gov/formularyadvisor/DOC_PDF/CRE_Ketamine_for_Acute_Pain_in_VHA_ED_or_UCC_Rev_APR_2024.pdf'),
  S('borland', 'Borland M and others. Intranasal fentanyl versus intravenous morphine in children. Ann Emerg Med 2007', 2007, 'https://doi.org/10.1016/j.annemergmed.2006.06.016', 'abstract only'),
  S('reynolds', 'Reynolds SL and others. Intranasal ketamine compared with intranasal fentanyl in children. Acad Emerg Med 2017', 2017, 'https://doi.org/10.1111/acem.13313', 'abstract only'),
  S('rchinf', 'Royal Children’s Hospital Melbourne. Intranasal fentanyl', 2024, 'https://rch.org.au/clinicalguide/guideline_index/Intranasal_fentanyl'),
  S('rchpain', 'Royal Children’s Hospital Melbourne. Acute pain management', 2024, 'https://www.rch.org.au/clinicalguide/guideline_index/Acute_pain_management/'),
  S('apaplabel', 'DailyMed. Acetaminophen injection label', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8481d9f3-d2a5-457f-b92c-99445d063c8f'),
  S('morph', 'DailyMed. Morphine sulfate injection label', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=be420e8b-bcb0-49b5-bb4d-1df8b9959809'),
  S('aap', 'Hadland SE and others. Opioid prescribing for acute pain in children and adolescents: AAP guideline. Pediatrics 2024, summary', 2024, 'https://epocrates.com/online/article/aap-releases-guideline-on-outpatient-opioid-prescribing-for-acute-pediatric', 'summary of the guideline'),
  S('cdcmme', 'CDC opioid prescribing guideline 2022, recommendation 4: practice points and conversion factors', 2022, 'https://epocrates.com/sites/epocrates/files/2022-11/Rec4%20Practice%20Points%202022118.pdf', 'summary; the MMWR page was cut off before this table'),
  S('cdcop', 'Dowell D and others. CDC guideline for prescribing opioids for pain. MMWR 2022', 2022, 'https://www.cdc.gov/mmwr/volumes/71/rr/rr7103a1.htm'),
  S('ash', 'Brandow AM and others. ASH 2020 guidelines for sickle cell disease: acute and chronic pain. Blood Adv 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7322963'),
  S('flop', 'Florida Statutes 456.44: controlled substance prescribing', 2024, 'https://www.flsenate.gov/Laws/Statutes/2024/456.44', '2024 text'),
  S('suz', 'Journavx (suzetrigine) prescribing information', 2025, 'https://www.drugs.com/pro/journavx.html'),
  S('fdans', 'FDA. Avoid NSAIDs in pregnancy at 20 weeks or later', 2020, 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-recommends-avoiding-use-nsaids-pregnancy-20-weeks-or-later-because-they-can-result-low-amniotic'),
];

const topics: Topic[] = [];
const questions: Question[] = [];
const flashcards: Flashcard[] = [];
const cases: CaseFile[] = [];

/* ═════════════ 1. wound repair ═════════════ */
topics.push({
  id: 'wound-repair', name: 'Cuts and how to close them', short: 'Wounds', pillar: 'trauma', hue: 215, icon: 'Scissors',
  oneLiner: 'Test what lies under the cut, wash it, then choose the least that holds the edges together.',
  bigIdeas: [
    'Test nerve, tendon and blood flow before you numb. After the needle the nerve exam is gone.',
    'Washing prevents infection. Thread does not, and neither do antibiotics for a plain cut.',
    'Edges that turn up heal flat. Edges that roll in leave a groove.',
    'The place on the body decides thread size and the day it comes out.',
    'There is no fixed number of hours after which a clean wound must stay open.',
    'Many small cuts need no thread: glue, strips, a hair twist, or nothing.',
  ],
  tools: ['suture-lab', 'closure-picker', 'tetanus-table'],
  facts: [
    F('Words you need', '- Laceration: skin torn or split by force; an incised wound is cut by an edge\n- Primary closure: closed now\n- Secondary intention: left open, fills from the bottom\n- Delayed primary closure: cleaned, dressed, closed days later if still clean\n- Eversion: edges tilted slightly up\n- Undermining: freeing skin from the fat below so that it slides\n- Dehiscence: a closed wound that reopens\n- Galea: the tough sheet under the scalp', ['lac', 'stitch']),
    F('Before the needle: what lies below', '- Beyond the cut: light touch, movement against resistance, refill\n- Hand: test each tendon alone and look at it through its full travel, in the position the hand had when it was cut\n- Weakness or pain against resistance means a partial tendon cut until you have seen it whole\n- Glass, metal and stone show on a film; wood and plastic may not: use ultrasound (see [[pocus-trauma]])\n- Ask how, when, how deep, and who did it. In a child, does the story fit the wound? See [[child-protection]]', ['lac']),
    F('What raises the infection risk', 'In 2,663 patients followed for 30 days, 2.6% got infected (95% CI 2.0 to 3.3).\n- Leg: 4.1 times (2.5 to 6.8)\n- Longer than 5 cm: 2.9 times (1.6 to 5.2)\n- Diabetes: 2.7 times (1.1 to 6.5)\n- Visible dirt: 2.0 times (1.2 to 3.4)\nHours since the injury did not matter: repair after 12 hours was no worse.', ['quinn']),
    F('How long can you wait?', 'A clean cut may be closed up to 18 hours after injury, on the head up to 24. These are limits of the studies, not of biology: no “golden period” has been shown. Weigh dirt, site and patient more than the clock. A wound you do not trust: clean it, dress it, and look again in a few days.', ['lac', 'quinn'], { varies: true }),
    F('Wash', '- 50 to 100 mL for each cm of wound\n- 5 to 8 psi: a 19-gauge needle or splash guard on a 35 mL syringe, or a running faucet\n- Tap water did as well as saline: infection RR 0.84 (95% CI 0.59 to 1.19), low-quality evidence\n- Clean box gloves are fine: 4.4% infected against 6.1% with sterile gloves in 816 patients. Needle, thread and instruments stay sterile\n- Trim dead tissue. Do not shave the eyebrow', ['lac', 'water', 'gloves']),
    F('Glue, strips, hair', 'Glue needs a straight, dry, clean cut under 12 hours old, with no pull, away from joints, lip borders and bites.\n- Same scar as stitches, about 5 minutes faster, less pain\n- It reopens a little more: one extra for every 40 glued (95% CI 20 to 1,168)\n- Lay it on top, never inside the wound. Near the eye, cover the eye and tilt the head so that it runs away\n- Scalp: twist hair from both sides across the cut, one drop of glue\n- Strips: thin old skin, low pull', ['glue', 'lac']),
    F('How to make edges turn up', '- Enter and leave at 90 degrees, the same distance from the edge and the same depth on both sides\n- Make the loop wider at the bottom than at the top\n- First stitch in the middle, then halve each side\n- Space stitches about as far apart as the needle sits from the edge\n- Tie until the edges touch. Swelling will tighten the knot tomorrow', ['stitch']),
    F('Which stitch', '- Simple: most cuts\n- Buried, absorbable, knot down: takes the pull of a gaping wound before the skin is closed\n- Vertical mattress: far bites 4 to 8 mm from the edge, near bites 1 to 2 mm; lifts edges that want to roll in; leaves rail marks on a face\n- Horizontal mattress: bites 4 to 8 mm out and apart; holds fragile skin and stops scalp bleeding\n- Corner stitch: runs through the deep skin of the tip, so its blood supply survives', ['mattress', 'stitch']),
    F('Thread and days', '- Face: 5-0 or 6-0, out at 3 to 5 days\n- Scalp: 3-0 or 4-0 or staples, 7 to 10\n- Arm: 4-0 or 5-0, 7 to 10\n- Trunk, leg, hand, foot: 4-0 (back 3-0), 10 to 14\n- Over a joint: 14\n- Palm and sole: 3-0, 14 to 21\nThe bigger the first number, the thinner the thread. Absorbable thread on the surface gives the same scar and saves a child the removal.', ['lac', 'stitch'], { varies: true }),
    F('Borders and special places', '- Lip: ink the red border before you inject; first stitch there. More in [[teeth-face]]\n- Eyelid: eye surgeon if the edge, the inner corner or anything deeper than subcutaneous tissue is cut. See [[eye-injury]]\n- Ear: cover cartilage with skin, then a pressure dressing against a blood collection\n- Hand cut under 2 cm, nothing deep: leaving it alone gave the same scar at 3 months, less pain, 14 minutes less work\n- Call a surgeon: open fracture, tendon, nerve, salivary or tear duct', ['lac', 'hand']),
    F('Do not close now', '- Infected, or dirt you cannot get out\n- Deep punctures\n- Cat bites through the skin, human bites of the hand\n- Late, dirty wounds of the limbs\nA dog bite on the face is washed hard and closed: it gets infected seldom and the scar matters. See [[bites-rabies]].', ['lac', 'bites']),
    F('Tetanus', 'Dirty or major: soil, feces, saliva, puncture, crush, burn, frostbite, dead tissue.\n- Unknown or fewer than 3 doses: vaccine for every wound; add immune globulin 250 units IM if dirty\n- Full series: vaccine if the last dose was 10 years ago or more (clean) or 5 (dirty)\n- HIV or severe immune deficiency with a dirty wound: immune globulin too\n- Under 7 years: DTaP. From 7: Tdap if never given, otherwise Td or Tdap\nVaccine and globulin go in different limbs. Antibiotics do not prevent tetanus.', ['tet', 'tetvax'], { updated: 'CDC page reviewed September 2026' }),
    F('Antibiotics and aftercare', '- Plain cut: no tablets. Ointment on the stitches is enough\n- Water: a quick wash is safe within 12 hours; no soaking\n- Moist, closed dressing, changed when it lifts\n- Look at 2 days if risky\n- Scar on dark skin: raised or dark scars are more common; ask about earlier keloids before you choose a cosmetic step. Redness is hard to see: feel for heat, firmness and pain, and compare sides', ['lac', 'stitch']),
    F('Abscess: drain it', 'Pus needs a hole, not only a tablet. Ultrasound tells pus from swelling.\n- Trimethoprim-sulfamethoxazole for 7 days after drainage raised cure from 73.6 to 80.5% in patients over 12 (difference 6.9 points, 95% CI 2.1 to 11.7)\n- Loop: two small holes with a soft drain tied through them, no packing. In 217 patients failure was 13 against 20%; in children 0 against 21%\nSpreading infection belongs to Derm Master.', ['talan', 'loop']),
  ],
  traps: [
    'Numbing first and testing sensation second.',
    'Looking at a hand cut with the fingers straight when it happened in a fist: the tendon injury slides out of view.',
    'Pulling the knot tighter because the wound gapes, instead of placing a buried stitch.',
    'Shaving an eyebrow, or stitching a lip before marking its border.',
    'Refusing to close a clean face wound because it is 14 hours old.',
    'Giving immune globulin for a clean, minor cut.',
  ],
});
questions.push(
  Q('wound-repair', 1, 'A 34-year-old cook has a clean 3 cm cut on the forearm from a knife 14 hours ago. Sensation, strength and refill are normal. What is best?', ['Leave it open, because more than 6 hours have passed', 'Wash it well and close it now', 'Close it and give cephalexin for 7 days', 'Pack it and close it on day 4'], 1, 'Clean wounds may be closed up to 18 hours, and in 2,663 patients repair after 12 hours brought no more infection. The 6-hour rule has no support. Antibiotics do not lower infection in simple wounds that are not bites, and packing is for wounds you do not trust.', ['lac', 'quinn']),
  Q('wound-repair', 2, 'You tie a stitch and the skin edges roll inward. Which change fixes this?', ['A thicker thread with the same path', 'A tighter knot', 'A loop wider at depth than at the top', 'More stitches, set closer together than before'], 2, 'Entering at 90 degrees and taking a wider bite deep than at the surface pushes the edges up. A tighter knot adds ischemia and rolls the edges further. Thicker thread or more stitches repeat the same faulty path.', ['stitch']),
  Q('wound-repair', 3, 'A 5-year-old has a straight 2 cm forehead cut, 2 hours old, clean and dry once pressed, with edges that touch by themselves. The parents ask whether glue is worse than stitches. What do you say?', ['The scar is clearly worse with glue on a child’s face', 'Glue gets infected twice as often as stitches do', 'Glue may not be used on a face', 'The scar is the same; about 1 more in 40 reopens'], 3, 'Pooled trials found the same cosmetic result, less pain and shorter procedures, with a small rise in reopening (number needed to harm 40). Infection was not doubled. The face is the classic site, away from the lip border and with the eye protected.', ['glue', 'lac']),
  Q('wound-repair', 4, 'A 62-year-old gardener steps on a rusty rake. She does not know whether she ever finished a tetanus series. What does she need?', ['Vaccine and immune globulin 250 units', 'Vaccine now and a second dose tomorrow, no globulin', 'Immune globulin alone', 'Penicillin for 5 days'], 0, 'A puncture with soil is a dirty wound and her history is unknown, so she needs both: the vaccine works too slowly without memory. Vaccine alone would do for a clean, minor wound. Antibiotics do not prevent tetanus.', ['tet']),
  Q('wound-repair', 5, 'A 27-year-old has a clean 1.5 cm cut on the back of a finger. Tendon, nerve and joint are intact, and the edges lie close. What does the trial evidence support?', ['Two mattress stitches', 'Washing and a dressing, no stitches', 'Deep absorbable stitches, then glue on the skin', 'Referral to a hand surgeon'], 1, 'In 91 patients with hand cuts under 2 cm, leaving them alone gave the same scar at 3 months (difference 3 mm of 100), less pain and 14 minutes less treatment. Buried stitches in a finger add foreign material and risk the tendon. A surgeon is for deep injury.', ['hand']),
  Q('wound-repair', 6, 'A 9-year-old has a drained 3 cm buttock abscess. Which finding about the loop drain is true?', ['It failed more often than packing did in children and adults', 'It needs daily repacking', 'No child failed, against 21% with packing', 'It replaces the incision with a needle'], 2, 'In a randomized trial of 217 patients, failure in those up to 18 years was 0 with the loop and 21% with packing; in adults the two were alike. The loop avoids repacking, which is why pain at follow-up was lower. It still needs two small cuts.', ['loop']),
  Q('wound-repair', 7, 'A 45-year-old man with diabetes has a 7 cm cut over the shin with soil in it, 5 hours old. Which feature raised infection most in the largest cohort?', ['Five hours of delay', 'Male sex', 'Length over 5 cm', 'The leg as the site'], 3, 'The leg carried a relative risk of 4.1, length over 5 cm 2.9, diabetes 2.7 and contamination 2.0. He has all four, so wash generously, warn him and book a check. Delay did not predict infection.', ['quinn']),
);
flashcards.push(...C('wound-repair', [
  ['Primary closure, secondary intention, delayed primary closure', 'Closed now; left to fill from below; cleaned now and closed days later if it stays clean'],
  ['Irrigation: volume and pressure', '50 to 100 mL per cm of wound at 5 to 8 psi (19-gauge on a 35 mL syringe, or a faucet)'],
  ['How late may a clean cut be closed?', 'About 18 hours, 24 on the head; no true golden period has been shown'],
  ['Stitches out: face, scalp, arm, leg, sole', '3 to 5; 7 to 10; 7 to 10; 10 to 14; 14 to 21 days'],
  ['Four things that raise wound infection', 'Leg (4.1 times), over 5 cm (2.9), diabetes (2.7), dirt (2.0)'],
  ['What makes edges evert?', '90 degrees in and out, equal bites, loop wider at the bottom'],
  ['When does a wound need tetanus immune globulin?', 'Dirty or major and fewer than 3 doses or unknown; or dirty with HIV or severe immune deficiency. 250 units IM'],
  ['Tetanus booster with a full series', 'Clean: last dose 10 years ago or more. Dirty: 5 or more'],
  ['Where is glue wrong?', 'Joints, lip border, wet or dirty wounds, bites, edges under pull'],
  ['Corner stitch: where does it run in the tip?', 'Through the deep dermis, so that the tip keeps its blood supply'],
]));
cases.push(
  K('wound-repair-1', 'wound-repair', 'The split chin', 'A 4-year-old girl slips at the pool in Wellington, Florida. Chin split on the tiles 1 hour ago.', [
    { prompt: 'She sits on her father’s lap, crying, brown skin with good color. A 2.5 cm gaping cut under the chin. What first?', data: data([['HR', '118 /min'], ['RR', '24 /min'], ['SpO2', '99%'], ['Weight', '16 kg']]), choices: [
      yes('Check bite, jaw joints, teeth, then neck', 'A blow to the chin drives the jaw into its joints. Pain in front of the ear, a new bite or a stiff jaw means a fracture of the condyle until imaged.'),
      no('Numbing gel, then plan the repair', 'Gel is a good early step, but the jaw exam comes first.'),
      no('CT of the head', 'She has no sign of a brain injury. Apply the child head rule before any scan.'),
    ] },
    { prompt: 'Jaw, teeth and neck are normal. How do you numb the wound?', choices: [
      no('Numbing cream for intact skin, 60 minutes', 'Lidocaine-prilocaine cream is made for whole skin and is slow.'),
      no('Lidocaine 2% plain, 10 mL', '200 mg is 12.5 mg/kg. Her limit is 4.5 mg/kg, 72 mg.'),
      yes('Lidocaine, epinephrine, tetracaine gel, up to 3 mL', 'Twenty to 30 minutes on an open face wound; blanching shows that it works. If needed, add a little buffered lidocaine through the numb edge.'),
    ] },
    { prompt: 'After washing with 200 mL, the edges still stand 6 mm apart. Closure?', choices: [
      no('Glue alone', 'Glue holds skin that already touches. Under pull, and on a chin that moves, it splits.'),
      yes('Two buried stitches first', 'The buried absorbable stitches carry the pull. The surface can then take fine absorbable thread, or glue on top.'),
      no('Tight 4-0 simple stitches', 'Tight thread cuts the skin and leaves track marks, worst on a face.'),
    ] },
    { prompt: 'Her record shows 4 DTaP doses, the last 2.5 years ago. Tetanus?', choices: [
      yes('Nothing today', 'Three or more doses and under 5 years: covered for any wound. Her next routine dose is due at 4 to 6 years anyway.'),
      no('Tdap', 'Under 7 years the product is DTaP, and she is not due for this wound.'),
      no('Immune globulin', 'Only for dirty wounds without a finished series, or severe immune deficiency.'),
    ] },
  ], 'Chin first, skin second. Take the pull out deep, and the surface is easy.', ['lac', 'stitch', 'tet', 'tetvax', 'lido']),
  K('wound-repair-2', 'wound-repair', 'A clean cut, a silent tendon', 'A 41-year-old roofer cut the back of his right hand on sheet metal while gripping it.', [
    { prompt: 'A 3 cm cut over the back of the hand below the middle finger. It looks shallow. Best exam?', data: data([['HR', '84 /min'], ['BP', '138/82'], ['Bleeding', 'stopped with pressure'], ['Refill', '2 s']]), choices: [
      no('Look into the wound once with the hand lying flat', 'The tendon was cut while he gripped. With fingers straight, the injured part has slid away from the skin wound.'),
      yes('Test each finger, then look through a full fist', 'Strength against resistance first, then watch the tendon glide past the wound from straight to fist.'),
      no('Film and close if there is no fracture', 'Metal shows on film, a cut tendon does not.'),
    ] },
    { prompt: 'He can straighten the finger but it hurts against resistance. In a fist you see a white strand, half cut. What now?', choices: [
      no('Close the skin and let him work', 'A half-cut tendon can rupture days later under load.'),
      no('Ointment, a small dressing and full use of the hand from today', 'The tendon is exposed and injured.'),
      yes('Call the hand surgeon, wash, close or cover the skin, splint', 'The surgeon decides on repair by how much is cut. The splint protects it until then.'),
    ] },
    { prompt: 'His last tetanus shot was 7 years ago after a full series. The metal was dirty with roof grit.', choices: [
      yes('Booster today, no immune globulin', 'Dirty wound, 5 years or more since the last dose: booster. His finished series makes globulin unnecessary.'),
      no('Nothing, because 10 years have not passed', 'Ten years applies to clean, minor wounds.'),
      no('Booster and immune globulin', 'Globulin is for people without a finished series.'),
    ] },
    { prompt: 'He asks when stitches on the back of the hand come out.', choices: [
      no('3 to 5 days', 'That is the face.'),
      yes('10 to 14 days', 'Hand skin moves and heals slower than the face. Palms take 14 to 21.'),
      no('21 to 28 days', 'Too long: track marks and infection along the thread.'),
    ] },
  ], 'Look at the tendon in the position the hand had when it was cut.', ['lac', 'tet', 'fight']),
);

/* ═════════════ 2. numbing ═════════════ */
topics.push({
  id: 'numbing', name: 'Local anesthetics and blocks', short: 'Numbing', pillar: 'trauma', hue: 190, icon: 'Syringe',
  oneLiner: 'Work out the mL before you draw up, make it hurt less, block the nerve when the wound is wide.',
  bigIdeas: [
    'Percent times 10 is mg per mL: 1% is 10 mg/mL.',
    'The limit is a dose per kg with a ceiling. In a small child it is a few mL.',
    'Epinephrine raises the limit, lengthens the effect and is safe in healthy fingers.',
    'Slow, warm, buffered, thin needle, through the wound edge: that is what decides the pain.',
    'One block can replace ten injections and leaves the wound its shape.',
    'If a numbed patient becomes odd, twitches or seizes: stop, airway, lipid.',
  ],
  tools: ['local-max', 'block-map', 'last-drill'],
  facts: [
    F('Words you need', '- Amide: lidocaine, bupivacaine, ropivacaine (each has an “i” before “-caine”); broken down in the liver\n- Ester: tetracaine, procaine, benzocaine\n- Infiltration: injected into the wound edge\n- Field block: a ring around it\n- Nerve block: near the nerve, away from the wound\n- LET: lidocaine, epinephrine, tetracaine gel for open wounds\n- LAST: local anesthetic systemic toxicity, too much drug in the blood', ['infil', 'last']),
    F('How it works', 'The drug crosses the nerve membrane and shuts sodium channels from inside, so no signal travels. Thin pain fibers stop before thick touch fibers: “sharp” goes, pressure stays, and it helps to say so before you start. In acid, infected tissue less drug crosses the membrane: block the nerve further up instead.', ['infil']),
    F('Onset and length', '- Lidocaine: under 2 minutes, lasts 30 to 60 minutes\n- Lidocaine with epinephrine: 1 to 4 hours; wait 5 minutes for a dry field\n- Bupivacaine: about 5 minutes, 2 to 4 hours\n- Ropivacaine for blocks: 6 to 14 hours', ['infil', 'wrist']),
    F('Maximum doses', '- Lidocaine plain: 4.5 mg/kg, most 300 mg\n- Lidocaine with epinephrine: 7 mg/kg, most 500 mg\n- Bupivacaine: 2 mg/kg, most 175 mg plain or 225 mg with epinephrine, not again within 3 hours, 400 mg a day\n- Under 6 months: cut any amide maximum by 30%\n- Bupivacaine: the US label does not recommend it under 12; children’s hospitals use 2 mg/kg in blocks\nFamily medicine tables use 4 mg/kg for plain lidocaine. Count every wound, every top-up and the gel.', ['lido', 'bupi', 'aapd', 'infil', 'rchfib'], { varies: true }),
    F('From percent to mL', 'mL allowed = kg x mg/kg / (percent x 10).\n- 20 kg child, lidocaine 1% plain: 20 x 4.5 / 10 = 9 mL\n- Same child, 2%: 4.5 mL\n- 70 kg adult, 1%: 315 mg by weight, held at 300 mg = 30 mL\nNeed more volume? Use 0.5%, add epinephrine, or block the nerve.', ['lido']),
    F('Make the needle hurt less', '- Gel first (LET), or a numb edge from the last injection\n- Buffer: 1 mL sodium bicarbonate with 9 mL lidocaine 1%\n- Warm to body temperature\n- 27 to 30-gauge needle, through the open wound edge, not the skin\n- Slowly, while drawing back\n- Pinch or vibrate the skin next to it\nThe Cochrane review behind buffering (about 1 to 2 points less pain of 10) was withdrawn in 2015 over a sponsorship rule, not its data.', ['lac', 'infil', 'buffer']),
    F('LET gel', 'From 1 month of age. Up to 3 mL on the open wound for 20 to 30 minutes, lasts about 1 hour. Best on face and scalp, cuts under 5 cm. The pale rim shows where it works; on dark skin look for a dull gray rim and test with a needle tip. Put it on at triage. Traditional advice keeps it off fingers, nose and ear lobes.', ['lac']),
    F('Epinephrine in fingers', 'Up to 1:100,000 is safe in healthy fingers: a review found no dead tissue in over 10,000 procedures. Nose and ears: 1:200,000. Avoid it where blood flow is already poor: vascular disease, crushed or white finger. Bottles with epinephrine contain sulfite.', ['lac', 'lido'], { varies: true }),
    F('Finger block', 'Two nerves run along each side, front and back.\n- From the back at the web space: 0.5 to 1 mL just under the skin, advance beside the bone to the palm side, 0.5 to 1 mL more; repeat on the other side\n- Middle three fingers: the two palm-side nerves are enough; thumb and little finger need all four\n- Wait 5 to 10 minutes, and use a tourniquet for as short a time as you can', ['infil']),
    F('Wrist and face blocks', '- Median: between palmaris longus and flexor carpi radialis. Thumb to half the ring finger, palm side\n- Ulnar: under the ulnar wrist tendon. Little finger and half the ring finger\n- Radial: a ring under the skin above the radial styloid. Back of thumb, index and middle, not their nail beds\n- Forehead: along the brow, 2 to 4 mL\n- Infraorbital: 1 to 3 mL through the gum, at the second premolar. Lower lid to upper lip\n- Mental: 1 to 2 mL at the gum below the second premolar. Lower lip and chin\nWrist: 5 to 10 mL by landmark, 2 to 5 mL by ultrasound.', ['wrist', 'infil']),
    F('Fascia iliaca and femoral block', 'For a broken hip or femur. The drug spreads under one sheet of fascia to the femoral nerve and the outer thigh nerve.\n- Point: line from the front hip spine to the pubic tubercle, outer third point, 1 cm below. Feel for the artery\n- Adult (UK): bupivacaine 0.25%, 40 mL over 50 kg, 30 mL under, never above 2 mg/kg\n- Child: ropivacaine 3 mg/kg, or bupivacaine 2 mg/kg, in 0.8 mL/kg\n- Works in 15 to 30 minutes, lasts 3 to 10 hours. Monitor for 1 hour\n- Not with INR above 1.5, platelets under 100, or infected skin', ['rcemfib', 'rchfib'], { varies: true, updated: 'UK document 2026' }),
    F('Drug in the blood: the signs', 'Numb mouth, metal taste, ringing ears, agitation, twitching, then seizure, then slow rhythm, wide QRS, low pressure, arrest.\n- A seizure is the first sign in about half\n- The classic warnings appear in only 16 to 30%\n- About 4 in 10 recent cases start later than 10 minutes\n- About 1 in 1,000 nerve blocks\n- At risk: infants, frail, small muscle mass, heart, liver or kidney disease, low oxygen, acidosis\n- Infants show sleepiness, apnea or a slow heart', ['lastrev', 'last']),
    F('Drug in the blood: what to do', '- Stop injecting, call for help and for lipid 20%\n- Airway and oxygen: low oxygen and acid make it worse\n- Seizure: benzodiazepine, see [[seizure]]\n- Lipid 20%, over 70 kg: 100 mL in 2 to 3 minutes, then 250 mL in 15 to 20 minutes\n- 70 kg or less: 1.5 mL/kg, then 0.25 mL/kg a MINUTE, by ideal weight\n- Not stable: repeat the bolus, double the rate. Most 12 mL/kg\n- Epinephrine in small doses, 1 mcg/kg or less. No vasopressin, beta-blocker, calcium channel blocker or lidocaine\n- Watch 2 hours after a seizure, 4 to 6 after circulatory trouble', ['last', 'lastrev'], { varies: true }),
    F('“I am allergic to lidocaine”', 'True allergy to amides is rare. Most stories are a faint, or a racing heart from epinephrine. Ask what happened and which drug.\n- Ester reaction: an amide is fine, they do not cross\n- Reaction to a multi-dose vial: may be the preservative; use a preservative-free single-dose vial\n- Asthma with sulfite sensitivity: plain lidocaine, no epinephrine\n- True amide allergy: an ester such as procaine', ['lido', 'infil']),
    F('Infants and children', '- A 5 kg baby at 3 months: 3.1 mL of 0.5% plain lidocaine is the ceiling\n- Benzocaine is barred under 2 years and prilocaine is risky in young infants: both can turn hemoglobin into a form that carries no oxygen\n- Numbing cream over large areas has poisoned infants\n- After a mouth block, warn parents: children chew the numb lip', ['aapd', 'acepped', 'lido']),
  ],
  traps: [
    'Reading 1% as 1 mg/mL. It is 10.',
    'Forgetting that gel, first injection and top-up share one limit.',
    'Waiting for ringing ears before thinking of toxicity: half start with a seizure.',
    'Full 1 mg epinephrine for a collapse after a block.',
    'Reading the lipid infusion as mL/kg an hour: it runs per minute.',
    'Injecting straight into pus and wondering why it hurts.',
  ],
});
questions.push(
  Q('numbing', 1, 'A 12 kg toddler has several leg cuts. You have lidocaine 1% without epinephrine. What is the most you may inject?', ['1.2 mL', '12 mL', '5.4 mL', '8.4 mL'], 2, '4.5 mg/kg x 12 kg = 54 mg, and 1% holds 10 mg per mL, so 5.4 mL. 8.4 mL is the limit with epinephrine (7 mg/kg). 12 mL would be 10 mg/kg, over twice the plain limit.', ['lido']),
  Q('numbing', 2, 'Two minutes after a fascia iliaca block, an 81-year-old woman of 52 kg seizes. Airway is held and a benzodiazepine stops it, then the QRS widens and pressure falls. Which dose is right?', ['Lipid 20%, 78 mL in 2 to 3 minutes', 'Lidocaine 100 mg IV', 'Epinephrine 1 mg IV', 'Lipid 20%, 0.25 mL/kg over an hour'], 0, 'At 70 kg or less the bolus is 1.5 mL/kg: 78 mL, then 0.25 mL/kg per minute. Lidocaine adds to the same block. A full 1 mg of epinephrine worsens the rhythm: the limit is about 1 mcg/kg, 50 mcg. The last choice reads minutes as hours.', ['last']),
  Q('numbing', 3, 'A healthy 30-year-old needs a wound on the index finger closed. What is true about lidocaine with epinephrine 1:100,000 in the finger block?', ['It is forbidden in any end artery', 'It is safe in a finger with normal blood flow', 'It works only with a tourniquet kept on throughout', 'It shortens the block'], 1, 'Over 10,000 published finger procedures with epinephrine showed no dead tissue. It lengthens the block and dries the field, which often makes a tourniquet needless. Avoid it when flow is already poor.', ['lac', 'infil']),
  Q('numbing', 4, 'A 25-year-old says she is allergic to “the dentist’s shot”: her heart raced and she shook for ten minutes. She needs a cut repaired. Best reading?', ['Amide allergy: use no local anesthetic', 'Ester allergy: bupivacaine is the only choice left', 'Anaphylaxis: give epinephrine first', 'Epinephrine effect: a local anesthetic can be used'], 3, 'A short racing heart and tremor without rash, wheeze or low pressure fits absorbed epinephrine. True amide allergy is rare. Offer plain lidocaine and explain. Withholding pain relief is the wrong price for a side effect.', ['infil', 'lido']),
  Q('numbing', 5, 'Which nerve block numbs the nail bed of the middle finger?', ['Radial at the wrist', 'Median at the wrist', 'Ulnar at the wrist', 'Radial and ulnar together'], 1, 'The median nerve supplies the palm side and wraps over the tips of index, middle and half the ring finger, including the nail beds. The radial nerve numbs the back of these fingers but spares the nail beds. The ulnar nerve covers the little finger side.', ['wrist']),
  Q('numbing', 6, 'A 4-month-old of 6 kg needs a scalp cut closed. How do you treat the lidocaine limit?', ['Same mg/kg as an adult', 'Double it, because clearance is fast', 'Cut it by 30%', 'Local anesthetics are barred under 1 year'], 2, 'Under 6 months, amides bind less and clear slower, so the calculated maximum is cut by 30%: 6 x 4.5 x 0.7 = 18.9 mg, 1.8 mL of 1%. LET gel can be used from 1 month and may spare the needle.', ['aapd', 'lac']),
  Q('numbing', 7, 'Which change lowers the pain of injection best supported by family medicine reviews?', ['Fast injection of the full volume to get it over with', 'Cold solution from the fridge', 'A 20-gauge needle', 'Bicarbonate 1 mL to 9 mL of lidocaine 1%'], 3, 'Lidocaine in the bottle is acid. Buffering 1:9, warming, a thin needle and slow injection each lower pain. Fast injection stretches tissue, and cold solution and a wide needle hurt more.', ['lac', 'infil']),
);
flashcards.push(...C('numbing', [
  ['1% lidocaine: mg per mL?', '10 (percent x 10)'],
  ['Lidocaine maximum, plain and with epinephrine', '4.5 mg/kg to 300 mg; 7 mg/kg to 500 mg'],
  ['Bupivacaine maximum', '2 mg/kg; 175 mg plain, 225 mg with epinephrine'],
  ['Infant under 6 months: amide limit', 'Cut by 30%'],
  ['LET: age, volume, time', 'From 1 month, up to 3 mL, 20 to 30 minutes'],
  ['Buffered lidocaine recipe', '1 mL sodium bicarbonate with 9 mL lidocaine 1%'],
  ['LAST', 'Local anesthetic systemic toxicity. First sign is a seizure in about half'],
  ['Lipid 20% at 70 kg or less', '1.5 mL/kg in 2 to 3 minutes, then 0.25 mL/kg per minute; most 12 mL/kg'],
  ['Epinephrine dose in local anesthetic toxicity', '1 mcg/kg or less'],
  ['Fascia iliaca block: entry point', 'Outer third point between front hip spine and pubic tubercle, 1 cm below'],
]));
cases.push(
  K('numbing-1', 'numbing', 'Nine cuts and one limit', 'A 6-year-old boy, 20 kg, ran through a glass door. Nine cuts on both legs, none deep.', [
    { prompt: 'The resident draws up three 10 mL syringes of lidocaine 1% plain. What is the most he may get?', data: data([['Weight', '20 kg'], ['HR', '122 /min', 'high'], ['BP', '98/60'], ['Pain', '7 of 10', 'high']]), choices: [
      no('20 mL', '200 mg is 10 mg/kg, over twice the limit.'),
      yes('9 mL', '20 x 4.5 = 90 mg, at 10 mg/mL.'),
      no('30 mL', 'That is the adult ceiling of 300 mg.'),
    ] },
    { prompt: 'You think he needs about 20 mL for all cuts. How do you stay safe?', choices: [
      no('Give 20 mL slowly over an hour', 'Slow absorption helps little. The total counts.'),
      no('Switch to bupivacaine 0.5%', 'His limit would be 40 mg, 8 mL, and the label does not recommend it under 12.'),
      yes('Gel, glue, and 0.5% with epinephrine', 'With epinephrine 7 mg/kg gives 140 mg: 28 mL of 0.5%. Gel and glue lower the need. If it is still too much, stage the repair or go to the operating room.'),
    ] },
    { prompt: 'After the seventh cut he says his mouth feels funny, then stares and twitches. First move?', data: data([['HR', '138 /min', 'high'], ['SpO2', '91%', 'low'], ['BP', '104/62']]), choices: [
      yes('Stop, open the airway, oxygen, call for lipid', 'Low oxygen and carbon dioxide drive more drug into the brain. Treat the seizure with a benzodiazepine.'),
      no('Finish the last two cuts quickly, then assess him', 'Every mL adds to the load.'),
      no('CT of the head', 'The timing explains it. Treat first.'),
    ] },
    { prompt: 'The seizure stops but the pressure falls to 62/30 and the QRS widens. Lipid 20% bolus?', choices: [
      no('5 mL', 'Too little: 0.25 mL/kg is the per-minute infusion.'),
      no('100 mL', 'That is the bolus above 70 kg.'),
      yes('30 mL', '1.5 mL/kg x 20 kg in 2 to 3 minutes, then 5 mL per minute. Ceiling 240 mL.'),
    ] },
  ], 'Work out the mL for the whole child before the first needle, and write it on the drape.', ['lido', 'last', 'bupi', 'lac', 'acepped']),
  K('numbing-2', 'numbing', 'The hip that cannot wait for a scan', 'An 84-year-old woman, 48 kg, fell at home. Left leg short and turned out.', [
    { prompt: 'She has had morphine 2 mg twice, is drowsy and cries out when moved. What helps most now?', data: data([['HR', '96 /min'], ['BP', '146/78'], ['SpO2', '93%', 'low'], ['GFR', '38 mL/min', 'low']]), choices: [
      no('More morphine until she sleeps', 'With weak kidneys its breakdown products build up. Drowsy with pain on movement calls for another route.'),
      yes('A fascia iliaca block', 'It numbs hip and thigh for hours and spares opioids. It also lowers the risk of confusion.'),
      no('Ketorolac 30 mg IV', 'Age, weight and kidneys all speak against it.'),
    ] },
    { prompt: 'She takes no blood thinner, INR 1.1, platelets 210. Volume of bupivacaine 0.25%?', choices: [
      no('60 mL', '150 mg is 3 mg/kg.'),
      no('40 mL', '100 mg is just above 2 mg/kg; 40 mL is the UK dose above 50 kg.'),
      yes('30 mL', '75 mg, 1.6 mg/kg. The UK dose under 50 kg, and inside 2 mg/kg down to 37.5 kg.'),
    ] },
    { prompt: 'Where does the needle go?', choices: [
      no('At the groin crease, right over the pulse', 'That is the femoral artery.'),
      yes('Outer third of the ligament line, 1 cm below', 'Two pops, or under the fascia on ultrasound. Aspirate every 5 mL.'),
      no('Two fingers above the knee', 'Too low for the hip.'),
    ] },
    { prompt: 'The block is in. What next?', choices: [
      yes('Monitor an hour, pain score at 30 minutes', 'Toxicity can come late, and earlier morphine acts harder once pain is gone.'),
      no('Send her to the film room alone', 'She needs watching for the first hour.'),
      no('Repeat the block at once if any pain persists at 10 minutes', 'It takes 15 to 30 minutes, and a repeat doubles the dose. Use another drug.'),
    ] },
  ], 'For a broken hip, numb the nerve and spare the brain.', ['rcemfib', 'rchfib', 'ketolabel', 'morph']),
);
/* ═════════════ 3. bites, rabies ═════════════ */
topics.push({
  id: 'bites-rabies', name: 'Bites, rabies and tetanus', short: 'Bites', pillar: 'trauma', hue: 25, icon: 'Bug',
  oneLiner: 'Wash first, then three questions: is a joint open, does it need an antibiotic, could the animal have rabies?',
  bigIdeas: [
    'Fifteen minutes of soap and water beat every drug that follows.',
    'Teeth decide: dogs tear, cats inject, a human tooth over a knuckle opens a joint.',
    'Rabies treatment is urgent, not frantic, if the animal can be watched or tested. It is urgent today if a bat or raccoon is gone.',
    'Rabies needs a way in: a bite, an open wound, or saliva in eye, nose or mouth.',
    'Globulin goes into and around the wound, once, never in the same syringe or limb as the vaccine.',
    'In Florida every possible rabies exposure is reported to the county health department.',
  ],
  tools: ['rabies-call', 'fight-bite', 'bite-antibiotic'],
  facts: [
    F('Words you need', '- Exposure: a bite, or saliva or nerve tissue in an open wound, eye, nose or mouth\n- PEP: treatment after an exposure, before illness\n- HRIG: human rabies immune globulin, ready-made antibodies\n- Reservoir: the species in which the virus lives on\n- Fight bite: a knuckle wound from a tooth\n- Pasteurella: the mouth germ of cats and dogs that infects within a day\n- Eikenella: the human mouth germ of fight bites; clindamycin alone misses it\n- B virus: a monkey herpes virus that can kill humans', ['flrab', 'pep', 'bites', 'fight', 'bvirus']),
    F('First ten minutes', '- Soap and running water, 5 to 10 minutes for any bite; add povidone-iodine if rabies is possible\n- Numb, then explore: depth, tendon, joint, tooth fragment\n- Film: deep bite, big dog, hand, or a child’s scalp (teeth can go through a thin skull)\n- Tetanus: saliva makes every bite a dirty wound. See [[wound-repair]]\n- Photograph with a ruler. A row of human tooth marks on a child: see [[child-protection]]', ['ufrab', 'pep', 'bites', 'tet']),
    F('Close it?', '- Dog, face: wash hard and close\n- Dog, elsewhere, fresh and low risk: may be closed\n- Dog, hand: leave open or ask a hand surgeon\n- Cat, through the skin: leave open\n- Human, hand: leave open\nThe trials on closing bites are few and do not settle it.', ['bites', 'lac', 'fight'], { varies: true }),
    F('Who needs an antibiotic', 'Prevention for 3 days if one of these holds:\n- Cat bite through the skin, puncture or crush\n- Hand, foot, face, genitals, near a joint or a prosthesis\n- Seen after 8 to 12 hours, or dirty\n- Weak immunity, no spleen, liver disease, swollen limb\nNo broken skin: none. Evidence: bites of the hand fell from many to few infections (OR 0.10, 95% CI 0.01 to 0.86; treat 4 to spare one), and no benefit was shown for all dog and cat bites together.', ['bites', 'bitecoch', 'bitechild'], { varies: true }),
    F('Which antibiotic', 'Amoxicillin-clavulanate covers Pasteurella, Eikenella, staphylococci and anaerobes.\n- Adult: 875/125 mg every 12 hours\n- Child: 22.5 mg/kg of amoxicillin every 12 hours, most 875 mg\n- 3 days to prevent, 7 to treat (the family medicine review says 3 to 7 for all)\nPenicillin allergy, two drugs together:\n- Doxycycline 2 mg/kg every 12 hours (most 100 mg) or trimethoprim-sulfamethoxazole 5 mg/kg of trimethoprim every 12 hours (most 160 mg)\n- PLUS clindamycin 10 mg/kg every 8 hours (most 450 mg) or metronidazole 10 mg/kg every 8 hours (most 500 mg)\nCephalexin alone is weak against Pasteurella and Eikenella.', ['bites', 'bitechild']),
    F('Fight bite', 'A small cut over a knuckle after a punch is a tooth in the joint until proven otherwise: more than half reach it. In the fist, skin, tendon and capsule are lined up. Open the hand and the holes slide apart, sealing germs in.\n- Ask directly; many say “I fell”\n- Look through the full range, film for tooth or fracture\n- Antibiotic, no closure, splint, hand surgeon if the joint or tendon is open\n- Red, swollen, painful to move: joint washout and IV drugs. One case missed for 3 weeks ended with infected bone', ['fight', 'bitecoch']),
    F('Signs of a deep hand infection', 'Four signs along a finger tendon: held bent, swollen like a sausage, sore along the tendon sheath, and pain when you straighten it. That finger needs a surgeon today. On dark skin redness is hard to see: use heat, swelling and pain on movement.', ['fight']),
    F('Rabies: who carries it', 'In Florida 114 animals tested positive in 2025: 43 raccoons, 42 bats, the rest cats, dogs, foxes, skunks and others.\n- High risk: bats, raccoons, foxes, skunks, bobcats, otters and OUTDOOR cats\n- Middle: stray dogs\n- Low: pets that look healthy, livestock\n- Squirrels, rats, hamsters: treatment almost never\nAbroad, dogs are the main source: a dog bite on a trip counts as high risk.', ['ufrab', 'flmed'], { updated: 'Florida numbers for 2025' }),
    F('Rabies: the decision', '- No bite, no saliva in a wound or mucosa: no exposure, stop\n- Healthy dog, cat or ferret that can be kept: watch 10 days. Alive and well on day 10: the bite passed no virus\n- High-risk animal that can be tested: hold and test, 1 to 2 working days\n- High-risk animal gone: start now\n- Face or neck: closer to the brain. Start early or decide with the department the same hour\n- Stray that bit a face or neck: Florida tests it instead of watching it', ['flrab', 'flmed', 'bat']),
    F('The bat in the bedroom', 'Bat teeth leave marks you may not see. Treat as an exposure when contact cannot be ruled out: someone woke with a bat in the room, or a bat was with a young child or a person who cannot tell.\n- Catch it without touching it and do not crush the head: testing needs the brain\n- Negative test: nothing more\n- Not caught: start vaccine and globulin\nA bat seen outdoors or in an attic, with no contact, needs no treatment.', ['flrab', 'bat']),
    F('Rabies: the treatment', '- Wash\n- HRIG 20 IU/kg once, day 0. As much as fits into and around the wound, the rest IM far from the vaccine. Can still be given up to day 7. No wound found: all IM\n- Vaccine 1 mL IM on days 0, 3, 7 and 14, same dose at every age\n- Weak immunity: a fifth dose on day 28, then check antibodies\n- Vaccinated before: days 0 and 3 only, no HRIG\n- Deltoid; outer thigh in small children; never the buttock\n- Pregnancy is no reason to hold back\nOnce symptoms start, almost nobody survives.', ['pep', 'ufrab'], { updated: 'CDC page updated November 2026' }),
    F('HRIG volume', 'Two strengths are sold: 300 IU/mL (HyperRAB) and 150 IU/mL (Kedrab, HyperRAB S/D). Read the vial.\n- 20 kg child: 400 IU = 1.3 mL or 2.7 mL\n- 75 kg adult: 1,500 IU = 5 mL or 10 mL\nIn a finger or ear, inject gently and stop when the skin turns tense; the rest goes IM.', ['hrig', 'pep']),
    F('Report and follow up', 'Florida: call the county health department for every possible rabies exposure, treated or not, at once for the head and neck. They find the animal, arrange the test and often the later vaccine doses. Send the patient home with written dates, and book day 3 before they leave. All other states report bites or exposures too, by their own rules.', ['flrab', 'flmed'], { varies: true }),
    F('Human blood and monkeys', '- Human bite without blood: no HIV treatment. Bloody saliva from someone known or likely to have virus in the blood: consider 28 days of drugs, first dose within 72 hours\n- Hepatitis B: check vaccine status in biter and bitten\n- Macaque: scrub 15 minutes. High-risk wound (deep, head, neck, trunk, or a sick animal): valacyclovir 1 g every 8 hours for 14 days in adults. Call the health department', ['hivbite', 'hivpep', 'bvirus', 'fight']),
  ],
  traps: [
    'Closing a knuckle cut in a man who says he fell.',
    'Sending a cat bite of the hand home without an antibiotic because it is only two dots.',
    'Starting the rabies series for a dog that sits healthy at the neighbor’s house.',
    'Sending the family home because no bite mark is seen after a night with a bat.',
    'Putting globulin and vaccine in the same arm, or vaccine in the buttock.',
    'Clindamycin alone for a penicillin-allergic patient: it misses Pasteurella and Eikenella.',
  ],
});
questions.push(
  Q('bites-rabies', 1, 'Parents wake to find a bat flying in the room of their 3-year-old. They opened the window and it left. No mark is found on her skin. What now?', ['Reassure them, as there is no bite', 'Watch her for 10 days', 'Start vaccine and immune globulin', 'Give vaccine only if she gets a fever'], 2, 'A child of 3 cannot say whether she was bitten, the marks can be invisible, and the bat cannot be tested. That is treated as an exposure. The 10-day watch is for dogs, cats and ferrets, never for bats. Waiting for symptoms means waiting for a fatal disease.', ['flrab', 'bat', 'pep']),
  Q('bites-rabies', 2, 'A healthy, owned dog bites a jogger on the calf in Palm Beach County. The owner is known. What is right for rabies?', ['Confine and watch the dog for 10 days', 'Start the 4-dose series now and stop on day 10', 'Kill and test the dog', 'Immune globulin alone'], 0, 'If a dog still looks healthy 10 days after the bite, it was not shedding virus on that day. Starting now adds cost for no gain. Testing kills a healthy animal, and globulin is never given alone.', ['flrab', 'flmed']),
  Q('bites-rabies', 3, 'A 24-year-old has a 5 mm cut over the third knuckle. He “hit a wall” last night. It hurts to bend the finger. What must be done?', ['Glue, a plain dressing and return only if it turns red', 'One simple stitch and an ice pack', 'Buddy tape for 2 weeks', 'Explore in motion, film, antibiotic, leave open'], 3, 'A small knuckle cut after a punch is a tooth wound until proven otherwise, and over half enter the joint. The tendon hole moves away when the hand opens, so look in full flexion too. Closing it seals mouth germs in the joint.', ['fight', 'bitecoch']),
  Q('bites-rabies', 4, 'A 16 kg child was bitten by a raccoon that ran off. How much rabies immune globulin at 300 IU/mL?', ['0.5 mL', '1.1 mL', '2.1 mL', '5.3 mL'], 1, '20 IU/kg x 16 kg = 320 IU; at 300 IU/mL that is 1.07 mL. With the 150 IU/mL product it is 2.1 mL, so read the vial. Put as much as fits around the wound and the rest in a muscle far from the vaccine.', ['pep', 'hrig']),
  Q('bites-rabies', 5, 'A cat bit a 50-year-old woman on the wrist 3 hours ago: two punctures. She had hives and wheeze with penicillin. Which plan covers the likely germs?', ['Doxycycline plus clindamycin', 'Clindamycin alone', 'Cephalexin alone, 500 mg four times', 'No drug until it turns red'], 0, 'Cat punctures of the hand and wrist need prevention. Doxycycline covers Pasteurella and clindamycin adds anaerobes and streptococci. Clindamycin alone misses Pasteurella, cephalexin is weak against it, and a wrist infection may already sit in a joint by the time it is red.', ['bitechild', 'bites']),
  Q('bites-rabies', 6, 'A veterinary nurse had the full rabies vaccine series 3 years ago. A stray outdoor cat bites her and escapes. What does she need?', ['Four doses of vaccine over 14 days and globulin', 'Globulin only', 'Two doses, days 0 and 3, no globulin', 'Nothing'], 2, 'Someone vaccinated before gets two boosters and no globulin: globulin could blunt her own memory response. The full series is for people never vaccinated. Doing nothing ignores a high-risk animal that cannot be tested.', ['pep', 'flmed']),
  Q('bites-rabies', 7, 'Which bite should be left open after washing?', ['A dog tear of the cheek, 2 hours old', 'A cat puncture of the forearm', 'A dog tear of the scalp, 3 hours old', 'A dog tear of the lip border, 1 hour old'], 1, 'Cat teeth make deep, narrow holes that cannot be washed to the bottom. Face and scalp have rich blood flow and matter for looks, so dog tears there are washed and closed, the lip starting at its border.', ['bites', 'lac']),
);
flashcards.push(...C('bites-rabies', [
  ['Rabies exposure', 'Bite, or saliva or nerve tissue in an open wound, eye, nose or mouth'],
  ['Rabies vaccine days, never vaccinated', '0, 3, 7, 14 (and 28 with weak immunity)'],
  ['Rabies plan if vaccinated before', 'Days 0 and 3, no immune globulin'],
  ['HRIG dose and latest day', '20 IU/kg once, in and around the wound; up to day 7'],
  ['Which animals can be watched 10 days?', 'Dogs, cats and ferrets that look healthy'],
  ['High-risk animals in Florida', 'Bats, raccoons, foxes, skunks, bobcats, otters, outdoor cats'],
  ['Amoxicillin-clavulanate for bites', '875/125 mg every 12 hours; child 22.5 mg/kg every 12 hours; 3 days to prevent, 7 to treat'],
  ['Fight bite', 'Tooth wound over a knuckle; over half reach the joint'],
  ['Germ of cats and dogs; germ of human mouths', 'Pasteurella; Eikenella'],
  ['Macaque bite: first and second step', 'Scrub 15 minutes; valacyclovir 1 g every 8 hours for 14 days if high risk'],
]));
cases.push(
  K('bites-rabies-1', 'bites-rabies', 'The raccoon at the trash can', 'A 7-year-old boy, 22 kg, in Royal Palm Beach tried to pet a raccoon at noon. It bit his hand and ran away.', [
    { prompt: 'Three punctures and a 1 cm tear on the back of the left hand. What first?', data: data([['HR', '104 /min'], ['Temp', '36.9 °C'], ['Weight', '22 kg'], ['Vaccines', 'up to date, 5 DTaP']]), choices: [
      no('Rabies vaccine, then the wound', 'Washing lowers the virus load and comes before the syringe.'),
      yes('Soap and running water, then povidone-iodine', 'Do it for 5 to 10 minutes or more, with numbing if it hurts.'),
      no('Close the tear with stitches while it is still fresh', 'A bite of the hand stays open.'),
    ] },
    { prompt: 'Tendons and joints are fine. Rabies decision?', choices: [
      no('Wait 10 days and see', 'Ten days works for a dog you can watch. The raccoon is gone, and it is no dog.'),
      no('No treatment, daytime raccoons are tame', 'Raccoons carry more rabies than any other animal in Florida.'),
      yes('Start vaccine and globulin today', 'High-risk species, skin broken, no animal to test. Report it to the county too.'),
    ] },
    { prompt: 'Your pharmacy has HRIG 300 IU/mL. How much, and where?', choices: [
      yes('1.5 mL: into the wound, the rest in the thigh', '440 IU / 300 = 1.47 mL. The hand takes little; the rest goes IM, away from the vaccine arm.'),
      no('1.5 mL in the deltoid with the vaccine', 'Same limb, same place: globulin can block the vaccine there.'),
      no('4.4 mL in the buttock', 'Wrong volume, and nothing in the wound where the virus sits.'),
    ] },
    { prompt: 'What else goes home with him?', choices: [
      no('Dates for the next vaccine doses, and nothing else unless it turns red', 'Dates matter, but a hand puncture also needs an antibiotic.'),
      yes('Amoxicillin-clavulanate, dates for days 3, 7, 14, county number', '22.5 mg/kg = 495 mg every 12 hours for 3 days. His tetanus is current.'),
      no('A 28-day dose and antibody test', 'Only for weak immunity.'),
    ] },
  ], 'Gone and high risk means start today: wash, globulin in the wound, vaccine in another limb.', ['pep', 'flrab', 'flmed', 'hrig', 'bitechild', 'tet']),
  K('bites-rabies-2', 'bites-rabies', '“I scraped it at work”', 'A 28-year-old man, dark brown skin, with a sore right hand 2 days after a bar fight he does not mention.', [
    { prompt: 'A 6 mm crusted cut over the fourth knuckle. The hand looks normal in color. What do you do?', data: data([['HR', '98 /min'], ['Temp', '38.0 °C', 'high'], ['Knuckle', 'hot, firm, swollen'], ['Motion', 'pain at 10 degrees', 'high']]), choices: [
      yes('Ask about a punch, in private, and test motion', 'Redness hides on dark skin. Heat, firm swelling and pain on small movements speak for a joint infection.'),
      no('Call it a scrape and dress it, since there is no redness', 'Redness is the least reliable sign on dark skin.'),
      no('Tetanus shot and home', 'That treats the least urgent part.'),
    ] },
    { prompt: 'He admits he hit someone in the mouth. Film?', choices: [
      no('Not needed, it is soft tissue', 'Tooth chips, fractures and gas change the plan.'),
      yes('Yes: tooth, fracture, gas', 'Then a hand surgeon, because a painful joint 2 days after a tooth wound is septic until washed.'),
      no('MRI first', 'It would delay the washout.'),
    ] },
    { prompt: 'Which treatment?', choices: [
      no('Cephalexin by mouth, recheck in a week', 'Weak against Eikenella, and the joint stays full of pus.'),
      no('Clindamycin by mouth', 'Eikenella is resistant.'),
      yes('IV ampicillin-sulbactam and surgical washout', 'It covers the human mouth, and the joint needs opening.'),
    ] },
    { prompt: 'He asks about HIV. The other man’s status is unknown; there was no blood in his saliva.', choices: [
      no('Start 28 days of HIV drugs today and test him at 6 weeks', 'Without blood in the saliva this is no indication.'),
      yes('No HIV drugs; check hepatitis B vaccine status', 'The person he hit was exposed to his blood as well, so offer testing on both sides where possible.'),
      no('Isolation at home', 'It has no purpose.'),
    ] },
  ], 'A cut over a knuckle is a joint injury from a mouth until you have looked.', ['fight', 'bitecoch', 'bitechild', 'hivbite']),
);

/* ═════════════ 4. pain relief ═════════════ */
topics.push({
  id: 'pain-relief', name: 'Pain relief that works', short: 'Pain', pillar: 'trauma', hue: 280, icon: 'Pill',
  oneLiner: 'Two simple drugs together, a fast route for bad pain, a block where one fits, and few tablets to take home.',
  bigIdeas: [
    'Treat pain while you look for its cause. Good pain relief does not hide a surgical belly.',
    'Acetaminophen plus ibuprofen is the base under everything else.',
    'More of the same NSAID adds harm, not relief: 10 to 15 mg of ketorolac is the ceiling.',
    'The nose is the fastest route in a child without a line.',
    'Ask again at 15 to 30 minutes. One dose without a second look is not a plan.',
    'Codeine and tramadol have no place in children.',
  ],
  tools: ['pain-planner', 'analgesic-curves', 'opioid-math'],
  facts: [
    F('Words you need', '- Analgesic ceiling: the dose above which more drug gives no more relief\n- Multimodal: several drugs or methods that act at different points\n- Titrate: small repeated doses to effect\n- NSAID: ibuprofen, ketorolac and relatives; block prostaglandins\n- MME: morphine milligram equivalents, one scale for all opioids\n- Opioid-naive: takes no opioid regularly\n- Sub-dissociative ketamine: a dose for pain, far below the one that disconnects', ['cdcmme', 'motovket', 'vaket']),
    F('Measure it', 'Use a scale that fits the age: watch behavior under about 4 years, faces from 4, numbers later. See [[triage]] for the scales. In a person who cannot speak, ask the one who knows them. A quiet, still child may be the one in most pain. A normal pulse does not disprove pain.', ['rchpain']),
    F('Things that are not drugs', '- Splint, elevate, cool: a fracture that cannot move hurts less\n- Child on a lap, parent’s voice, bubbles, video\n- Infants up to 18 months: sucrose on the tongue 2 minutes before a needle: 0.5 to 1 mL under 1 month, 1 to 2 mL later. It lasts 5 to 8 minutes\n- Numbing gel at triage\n- A nerve block for hip, femur, hand and face wounds: [[numbing]]', ['rchpain', 'lac']),
    F('Acetaminophen', '- By mouth 15 mg/kg, most 1 g, every 4 to 6 hours. Most 60 mg/kg a day (4 g). Works in 30 minutes\n- IV: over 15 minutes. 50 kg and up: 1 g every 6 hours. Under 50 kg, from 2 years: 15 mg/kg, most 750 mg, every 6 hours, 75 mg/kg a day\n- IV is no stronger than the tablet; use it if nothing can go by mouth\n- US labels of liquid for home use give 10 to 15 mg/kg. See [[child-fever]]\n- Not in severe liver disease. Count combination tablets', ['rchpain', 'apaplabel'], { varies: true }),
    F('Ibuprofen', '- 10 mg/kg, most 400 mg, every 6 to 8 hours with food. US from 6 months, Australia from 3\n- Not with weak kidneys, dehydration, bleeding, stomach ulcer, blood thinners\n- Asthma is no bar unless an NSAID has set it off before\n- Pregnancy: avoid from 20 weeks: low amniotic fluid; from 30 weeks also the fetal duct', ['rchpain', 'fdans'], { varies: true }),
    F('Both together equal an opioid tablet', '411 adults with limb pain, average 8.7 of 10. Fall in pain at 2 hours:\n- Ibuprofen 400 mg + acetaminophen 1 g: 4.3\n- Oxycodone 5 mg + acetaminophen: 4.4\n- Hydrocodone 5 mg + acetaminophen: 3.5\n- Codeine 30 mg + acetaminophen: 3.9\nNo difference that patients would notice (P = .053). One dose, one hospital system, side effects not counted.', ['chang']),
    F('Ketorolac: 10 to 15 mg is enough', 'In 240 adults 10, 15 and 30 mg IV did the same at 30 minutes (from about 7.7 to 5.0). The label still allows 30 mg once, and 15 mg from 65 years, under 50 kg or with weak kidneys. Not with advanced kidney disease, bleeding, ulcer, suspected brain bleed, or on top of ibuprofen. The label starts at 17 years; a trial in children used 0.5 mg/kg, most 30 mg. For renal colic see [[kidney-stone]].', ['motovket', 'ketolabel'], { varies: true }),
    F('Fentanyl in the nose', '- 1.5 mcg/kg, most 100 mcg, from 12 months, half in each nostril by mist device\n- At 50 mcg/mL, 1.5 mL (75 mcg) is about all two nostrils hold\n- Add 0.1 mL to fill the device\n- Works in 5 minutes, lasts 30 to 60. Second dose 0.75 to 1.5 mcg/kg after 5 to 10 minutes\n- Matched IV morphine 0.1 mg/kg in 67 children with broken long bones\n- Not with a blocked or bleeding nose or a drowsy child\nGive the tablets at the same time.', ['rchinf', 'borland']),
    F('Morphine', '- Adult: 0.1 mg/kg IV, then small repeats. The label range is 0.1 to 0.2 mg/kg every 4 hours\n- Child over 1 year: 0.1 mg/kg as a first dose; up to 0.2 mg/kg (most 5 to 10 mg) in hospital guidelines\n- 1 to 12 months: 0.05 mg/kg on a monitor\n- Peak 5 to 10 minutes; drowsiness may lag to 30\n- Weak kidneys: less, less often. Fentanyl suits them better\n- Old age: start low, repeat sooner rather than give more\n- Watch sedation and breathing: a drowsy patient gets no more', ['morph', 'rchpain'], { varies: true }),
    F('Low-dose ketamine', 'For pain, 0.1 to 0.3 mg/kg IV over 10 to 15 minutes, most 30 mg.\n- 0.3 mg/kg matched morphine 0.1 mg/kg in 90 adults at 30 minutes (8.6 to 4.1 against 8.5 to 3.9)\n- Dizziness and a sense of unreality are common and short; a slow drip makes them rarer. Warn first\n- Caution: psychosis, heart ischemia, pregnancy, very high pressure\n- In the nose, 1 mg/kg matched fentanyl in 82 children, with twice the minor side effects\nHigher doses are sedation: see Sedation.', ['vaket', 'motovk', 'reynolds']),
    F('Sickle cell pain: the first hour', '- First dose within 1 hour of arrival, by any route: nose or under the skin if there is no line\n- Ask again every 30 to 60 minutes and repeat\n- Use the patient’s own plan and usual dose\n- Add an NSAID for 5 to 7 days if kidneys allow\n- No steroid for the pain alone\n- Fever, chest pain or low oxygen changes the case: see [[pneumonia]] and [[child-fever]]', ['ash']),
    F('Never in children: codeine and tramadol', 'Some people turn them into active drug very fast and stop breathing; others get nothing.\n- Barred under 12\n- Barred at 12 to 18 with obesity, sleep apnea or severe lung disease\n- Barred after tonsil or adenoid surgery under 18\n- Barred while breastfeeding, at any age', ['aap']),
    F('Going home', '- First: both simple drugs by the clock, not “if needed”, for 2 to 3 days\n- Opioid only if they fail, never alone, short-acting, lowest dose\n- Oxycodone: adult 5 mg; child over 1 year 0.1 mg/kg to start\n- Under 18: 5 days at most, unless trauma or surgery hurts longer; the AAP wants naloxone in the house with every opioid\n- Florida: Schedule II for acute pain 3 days; up to 7 if “ACUTE PAIN EXCEPTION” is written and the reason charted\n- Lock it up, take leftovers back', ['aap', 'flop', 'rchpain', 'cdcop'], { varies: true, updated: 'AAP guideline 2024' }),
    F('MME: one scale', 'mg a day times a factor: hydrocodone 1, morphine 1, oxycodone 1.5, hydromorphone 5, codeine 0.15, tramadol 0.2.\n- Usual start: 5 to 10 MME a dose, 20 to 30 a day\n- From 50 a day: little more relief, more harm. Stop and think\n- The scale compares risk. It is not a recipe for switching drugs\n- Benzodiazepines and opioids together stop breathing', ['cdcmme', 'cdcop']),
    F('New: suzetrigine', 'Blocks a sodium channel found on pain nerves outside the brain. FDA approval January 2025, adults only, moderate to severe acute pain.\n- 100 mg on an empty stomach, then 50 mg every 12 hours, tested up to 14 days\n- Against hydrocodone with acetaminophen: equal after abdominoplasty (difference 6.6, 95% CI -5.4 to 18.7), weaker after bunion surgery (-20.2, -32.7 to -7.7)\n- Not with strong CYP3A inhibitors, not in severe liver disease; some birth control pills fail\n- No trial against ibuprofen plus acetaminophen in the ED was found', ['suz'], { updated: 'Approved 2025' }),
  ],
  traps: [
    'Holding back pain relief until the surgeon has examined.',
    'Ketorolac 30 or 60 mg because the pain is bad.',
    'Ibuprofen plus ketorolac: the same drug class twice.',
    'Fentanyl in the nose and nothing longer-acting behind it.',
    'Morphine by habit in a patient on dialysis.',
    'Making a patient with sickle cell pain wait for blood results.',
  ],
});
questions.push(
  Q('pain-relief', 1, 'A 7-year-old of 24 kg has a bent forearm and pain of 9 of 10. No IV line. Which first dose works fastest?', ['Codeine 15 mg by mouth', 'Fentanyl 36 mcg in the nose', 'Morphine 2.4 mg into the muscle', 'Oxycodone 10 mg by mouth'], 1, '1.5 mcg/kg x 24 = 36 mcg, 0.72 mL of 50 mcg/mL split between nostrils, works in about 5 minutes. Codeine is barred under 12, a muscle injection hurts and is slow, and 10 mg of oxycodone is 0.4 mg/kg.', ['rchinf', 'borland', 'aap']),
  Q('pain-relief', 2, 'A 38-year-old with an ankle sprain asks for “something stronger” than ibuprofen 400 mg plus acetaminophen 1 g. What did the trial of 411 adults show at 2 hours?', ['Relief like that of three opioid tablets', 'Oxycodone was twice as good as the others', 'Codeine was best', 'The simple drugs did not work'], 0, 'Pain fell by 4.3 points with the simple pair and by 3.5 to 4.4 with opioid combinations, a difference below what patients notice. Side effects were not measured, but the simple pair carries no dependence.', ['chang']),
  Q('pain-relief', 3, 'A healthy 40-year-old needs IV ketorolac. Which dose gives full relief with the least drug?', ['60 mg', '30 to 45 mg', '45 to 60 mg', '10 to 15 mg'], 3, 'Ten, 15 and 30 mg gave the same relief at 30 minutes in 240 adults. That is the analgesic ceiling: more drug adds only stomach, kidney and bleeding risk. The label still allows 30 mg once.', ['motovket', 'ketolabel']),
  Q('pain-relief', 4, 'A 19-year-old with sickle cell disease has his usual back and leg pain, 9 of 10. SpO2 98%, no fever. What does the 2020 guideline ask for?', ['Blood count and reticulocytes before any opioid is given', 'A steroid burst', 'First dose within 1 hour, check every 30 to 60 minutes', 'Oxygen and fluids, then review at 4 hours'], 2, 'Rapid first treatment and frequent reassessment is a strong recommendation, using his own plan. Blood results do not change the first dose. Steroids are advised against because pain rebounds.', ['ash']),
  Q('pain-relief', 5, 'You prescribe oxycodone 5 mg every 6 hours to an adult who takes no opioids. How many morphine milligram equivalents a day at most?', ['20', '7.5', '30', '50'], 2, '4 doses x 5 mg = 20 mg, times 1.5 = 30 MME, the top of the usual starting range. 20 forgets the factor, 7.5 is one dose. From 50 a day harm rises with little more relief.', ['cdcmme']),
  Q('pain-relief', 6, 'A woman at 27 weeks has a wrist sprain. What is right?', ['Ibuprofen 400 mg', 'Ketorolac 15 mg IV', 'Tramadol 50 mg for 5 days, no splint', 'Acetaminophen 1 g and a splint'], 3, 'From 20 weeks NSAIDs can lower the amniotic fluid, so ibuprofen and ketorolac are out. Acetaminophen with a splint is the base. An opioid is not the next step for a sprain.', ['fdans', 'rchpain']),
  Q('pain-relief', 7, 'A Florida physician plans oxycodone for a 45-year-old with rib fractures and expects 6 bad days. What makes a 6-day prescription legal?', ['A verbal agreement', '“ACUTE PAIN EXCEPTION” on it, reason charted', 'Two separate 3-day prescriptions on the same day', 'Nothing: 7 days is the default'], 1, 'For acute pain, Schedule II opioids stop at 3 days in Florida. Up to 7 days needs the exception written on the prescription, and the need and lack of alternatives in the chart. A rib block and simple drugs may shorten it.', ['flop']),
);
flashcards.push(...C('pain-relief', [
  ['Analgesic ceiling', 'The dose above which more drug adds harm but no relief; ketorolac about 10 to 15 mg IV'],
  ['Acetaminophen and ibuprofen by mouth', '15 mg/kg (most 1 g) and 10 mg/kg (most 400 mg)'],
  ['Fentanyl in the nose', '1.5 mcg/kg, most 100 mcg, from 12 months; 5 minutes to work'],
  ['Morphine first IV dose: adult, child, infant 1 to 12 months', '0.1 mg/kg; 0.1 mg/kg; 0.05 mg/kg'],
  ['Ketamine for pain', '0.1 to 0.3 mg/kg IV over 10 to 15 minutes, most 30 mg'],
  ['MME factors: oxycodone, hydrocodone, hydromorphone', '1.5; 1; 5'],
  ['Sickle cell pain: time to first dose', 'Within 1 hour, then reassess every 30 to 60 minutes'],
  ['Codeine and tramadol are barred in...', 'Under 12; 12 to 18 with obesity, sleep apnea, lung disease; after tonsil surgery; breastfeeding'],
  ['NSAIDs in pregnancy', 'Avoid from 20 weeks'],
  ['Florida limit for Schedule II in acute pain', '3 days; 7 with the written acute pain exception'],
]));
cases.push(
  K('pain-relief-1', 'pain-relief', 'Nine out of ten, no line', 'A 3-year-old girl, 14 kg, fell from a bunk bed. Her right thigh is swollen and bent.', [
    { prompt: 'She screams when touched. What in the first 5 minutes?', data: data([['HR', '158 /min', 'high'], ['RR', '32 /min', 'high'], ['SpO2', '99%'], ['Pain (behavior scale)', '9 of 10', 'high']]), choices: [
      no('Place a line, then morphine', 'Two or three tries take 10 minutes of the worst pain.'),
      yes('Fentanyl in the nose', '1.5 x 14 = 21 mcg = 0.42 mL of 50 mcg/mL, half each side, plus 0.1 mL to fill the device.'),
      no('Ibuprofen by mouth alone', 'It starts at 30 minutes. Useful later, if she need not fast.'),
    ] },
    { prompt: 'Ten minutes later: pain 5, awake, SpO2 99%. The splint is ready. What now?', choices: [
      yes('Second nasal dose, then splint', 'Half to a full first dose after 5 to 10 minutes. Straightening and splinting then relieves more than any drug.'),
      no('Splint at once, since she already had her dose', 'Pain 5 at rest will be 9 during the move.'),
      no('Codeine syrup', 'Barred under 12.'),
    ] },
    { prompt: 'She will be moved for films and waits hours for surgery. What lasts?', choices: [
      no('Nasal fentanyl every 10 minutes', 'It lasts 30 to 60 minutes and the total is limited.'),
      no('Bupivacaine 0.5%, 20 mL, into the thigh', '100 mg is 7 mg/kg, over three times her limit.'),
      yes('A fascia iliaca block', 'Bupivacaine 2 mg/kg (28 mg) diluted to 0.8 mL/kg, on a monitor: 3 to 10 hours of relief.'),
    ] },
    { prompt: 'Once she is comfortable, what must you ask?', choices: [
      no('Nothing more', 'A broken thigh in a small child always needs the story checked.'),
      yes('How exactly she fell and who saw it', 'She walks and climbed the bunk, so it can fit. Undress her once and record what you see.'),
      no('Whether brittle bones run in the family, before all else', 'Worth asking, after the story.'),
    ] },
  ], 'Nose, splint, block: strong relief without a line.', ['rchinf', 'borland', 'rchfib', 'aap']),
  K('pain-relief-2', 'pain-relief', 'Pain, age and weak kidneys', 'A 79-year-old man, 70 kg, with a broken upper arm. GFR 24, takes apixaban.', [
    { prompt: 'Pain 8 of 10. The nurse asks for ketorolac 30 mg. Your answer?', data: data([['HR', '92 /min'], ['BP', '156/84', 'high'], ['GFR', '24 mL/min', 'low'], ['SpO2', '95%']]), choices: [
      no('Yes, once will not hurt', 'Weak kidneys and a blood thinner: each alone rules it out.'),
      no('Yes, but half the dose, and repeat it in 6 hours if needed', 'Fifteen milligrams is for mildly weak kidneys in the label, not for this pair of risks.'),
      yes('No: acetaminophen 1 g, a sling, small opioid doses', 'The base works at any kidney function; the sling stops the grinding.'),
    ] },
    { prompt: 'Which opioid fits his kidneys best?', choices: [
      yes('Small doses of fentanyl', 'It has no active breakdown product that builds up.'),
      no('Morphine 7 mg, then every 4 hours', 'Its active product collects and he may stop breathing hours later.'),
      no('Codeine tablets', 'Weak, unpredictable, and also cleared by the kidneys.'),
    ] },
    { prompt: 'Pain is 3 in the sling. What goes home?', choices: [
      no('Ibuprofen 400 mg three times a day', 'Same objections as ketorolac.'),
      no('Oxycodone 10 mg every 4 hours for 7 days, with ibuprofen for the nights in between', '90 MME a day in an old man who takes no opioids.'),
      yes('Acetaminophen by the clock, oxycodone 2.5 mg for nights, 3 days', 'Low dose, few tablets, a laxative and someone who checks on him.'),
    ] },
    { prompt: 'His daughter asks what to watch for.', choices: [
      no('Only the color and warmth of the hand below the sling', 'Important for the arm, not for the drug.'),
      yes('Hard to wake, slow breathing, confusion: call 911', 'Tell her before he leaves, and warn about falls and constipation.'),
      no('Nothing, the dose is small', 'Small doses add up when kidneys are weak.'),
    ] },
  ], 'Kidneys and blood thinners decide the drug. The sling decides the pain.', ['ketolabel', 'morph', 'rchpain', 'cdcmme']),
);
export const DOMAIN: Domain = { sources, topics, questions, flashcards, cases, notConfirmed: [
  'The AAP 2024 opioid guideline for children was read in two summaries, not in Pediatrics.',
  'The CDC 2022 conversion factors, the 5 to 10 and 20 to 30 MME starting range and the 50 MME line come from a summary of recommendation 4; the MMWR page loaded only in part.',
  'The ASRA 2020 checklist for local anesthetic toxicity was read as reproduced by the Anesthesia Patient Safety Foundation. UK documents give the lipid bolus over 1 minute and 15 mL/kg over an hour.',
  'An ACEP education page prints the lipid infusion as 0.25 mL/kg per hour. The site uses per minute, as in the checklist.',
  'The ACEP policy on low-dose ketamine sits behind a sign-in; the dose is from the VA criteria document and one trial.',
  'The PICHFORK trial of nasal ketamine and fentanyl received a published correction dated January 2027 whose text could not be read, so the trial is not used.',
  'Standard teaching not read at a source for this site: how undermining works, acid tissue weakening local anesthetics, pressure sensation lasting longer than sharp pain, the wait after a finger block, closing a clean wound a few days later, which germ each antibiotic covers in the bite grid (the pathway gives the drugs, not the grid), scar risk by skin color, fentanyl over morphine and codeine in advanced kidney disease in adults, and 911 advice.',
  'Vaccine and immune globulin in different limbs for tetanus is standard practice; the CDC wound page does not state it.',
  'How far skin, tendon and capsule shift in the fight-bite drawing, and the shape of the pain curves between their published onset and end, are sketches.',
  'Florida Statute 456.44 was read in its 2024 text; later changes were not searched line by line.',
  'Bupivacaine and ketorolac in children are outside their US labels; the doses shown are from children’s hospital guidelines and one trial.',
  'Many trials here were read as abstracts only: gloves, hand cuts, abscess drugs, loop drain, tap water, limb pain tablets, ketorolac doses, ketamine and nasal drugs.',
] };
