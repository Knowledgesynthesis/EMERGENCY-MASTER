# Emergency Master

Emergency medicine for children and adults, built for residents, students, nurses, paramedics, and pediatric, family, internal and emergency physicians. Every threshold, dose, score, time window and trial result was checked in December 2026 against the guideline, label or paper it comes from, and every fact on the site links to its source.

Live: https://emergency-master.vercel.app

## What is in it

73 topics in 11 groups, 229 interactive tools, 507 board-style questions, 147 branching cases, 725 flashcards, and a simulated shift, over 1,100 sources.

- **The first minutes**: triage, vital signs by age, the sick child, cardiac arrest, shock, oxygen, anaphylaxis, and when a test helps.
- **Chest, breath and rhythm**: six killers in chest pain, generated 12-lead ECGs, troponin pathways, aorta, asthma, pneumonia, collapsed lung, slow rhythms, fainting.
- **Head, brain and nerves**: headache, dizziness with moving eyes, stroke, seizures, coma, weakness, back pain with red flags.
- **Belly, pelvis and pregnancy**: belly pain by place and age, appendix and gallbladder, bleeding, dead or blocked bowel, stones, torsion, early and late pregnancy.
- **Fever and sepsis**: the first 90 days of life, the febrile child, sepsis against the 2026 guideline, meningitis.
- **Sugar, salts and hormones**: DKA by the 2024 rules, low glucose, adrenal and thyroid crises, potassium, sodium, the anion gap.
- **Injury**: the first survey, bleeding, torso, head, neck, generated fracture films, wounds, numbing, bites and rabies, pain relief.
- **Environment**: heat, cold, water, altitude, venom, smoke and carbon monoxide.
- **Eyes, ears, nose, throat and teeth**, and **children**: croup to bronchiolitis, vomiting, limp, crying and BRUE, child protection.
- **The craft of the department**: bedside ultrasound, agitation and capacity, handoff and a safe way home.
- **One shift**: eight patients, four hours, one doctor. Time moves only when you act.

All monitors, tracings, radiographs, CTs and ultrasound pictures are original drawings generated in the browser. No patient image is used.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, content check, then build
```

`npm run check` runs the content integrity check on its own: every fact, question and case carries a known source, no answer index is out of range, every tool key is placed on a topic, and every clinical formula reproduces its hand-worked value. The build fails if any of that is wrong.

## How the content is organised

```
src/content/domains/*.ts    facts, questions, flashcards, cases and sources, by subject
src/content/notes/*.md      your own text for the Intubation, Sedation, Fast heart rhythms and Poisoning pages
src/components/tools/*.tsx  the interactive tools, keyed by the ids topics refer to
src/components/ed/*.tsx     generated monitor, ECG, radiograph, head CT and ultrasound
src/lib/clinical/*.ts       the pure functions behind the tools, each with self-tests
src/sim/*.ts                the simulated shift: patients and engine
scripts/check-content.ts    the integrity check run before every build
```

Progress is kept in the browser only. The site works offline after the first visit.

## What is not here

Items that could not be confirmed in full primary text are listed on the Sources page, with what the site leaves out and why.
