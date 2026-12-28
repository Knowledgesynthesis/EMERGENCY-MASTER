# Derm Master

Dermatology for newborns, children and adults, on skin of every color, built for residents, students, nurses, and pediatric, family, emergency and internal medicine physicians. Every definition, dose, score, label age and trial result was checked in December 2026 against the guideline, label or paper it comes from, and every fact on the site links to its source.

Live: https://derm-master.vercel.app

## What is in it

77 topics in 10 groups, 229 interactive tools, 530 board-style questions, 154 branching cases and 769 flashcards, over 1,300 sources.

- **Reading and treating skin**: a lesion builder that names what you draw, one rash on six skin tones, a body atlas, a generated microscope, steroid and fingertip planners, a map of every biologic target, light, and small surgery.
- **Emergencies**: the sick patient with a rash, purpura with fever, necrotizing infection, toxic shock, burns and erythroderma.
- **Newborns, birthmarks and genes**: the first 60 days of skin, blisters that cannot wait, diaper rash, hemangiomas through ten years, congenital nevi, neurofibromatosis, epidermolysis bullosa and ichthyosis.
- **Infections and infestations**: exanthems day by day, Kawasaki disease, bacteria, ticks and syphilis, herpes, warts, fungi, scabies and lice.
- **Eczema and psoriasis**: EASI and PASI on drawn skin, patch testing, treatment ladders, pityriasis rosea and lichen planus.
- **Drugs, hives and blisters**: a drug timeline, detached skin counted the right way, DRESS, erythema multiforme, urticaria, angioedema, pemphigus and pemphigoid with immunofluorescence.
- **Acne and its relatives**: acne, rosacea, perioral dermatitis and hidradenitis suppurativa.
- **Hair, nails and pigment**: trichoscopy, alopecia areata, scarring hair loss, nails, vitiligo, dark marks and sun rashes.
- **Skin and the rest of the body**: lupus, dermatomyositis, scleroderma, granulomas, vasculitis, pyoderma gangrenosum, skin clues to internal disease, leg ulcers.
- **Moles and skin cancer**: a dermoscopy generator, find the ugly duckling, melanoma from first look to treatment, Mohs surgery step by step, and the rare cancers.

All pictures are original drawings generated in the browser. No clinical photograph is used.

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
src/components/tools/*.tsx  the interactive tools, keyed by the ids topics refer to
src/components/skin/*.tsx   skin patches, body and face charts and skin sections, on six tones
src/lib/clinical/*.ts       the pure functions behind them, each with self-tests
scripts/check-content.ts    the integrity check run before every build
```

Progress is kept in the browser only. The site works offline after the first visit.

## What is not here

Items that could not be confirmed in full primary text are listed on the Sources page, with what the site leaves out.
