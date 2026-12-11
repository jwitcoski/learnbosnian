# Project specs — How to Speak Bosnian in 30 Days

## Goals

- React website: Book 1 = Lesson 0 orientation + 30 one-hour **A1 present-tense** survival lessons (tourist / early expat)
- Past-tense storytelling and heavier grammar wait for **Book 2**
- Portable JSON → website, Scribus book pack, YouTube scripts, future Expo app
- Nightly cadence: AI draft → human review → publish
- Latin script only; Bosnian-focused; kilim-inspired theme
- **Expansion standard (2026-12-10):** all four books teach in full bilingual paragraphs (English body plus Bosnian twin in `bodyBs` fields), no short fragment sentences in prose, per-lesson quiz of 24 questions (about twenty minutes), section tests of 36 and a 48-question final, and at least four brand-new kilim-palette images per lesson with zero photo reuse corpus-wide. Standard: `content/EXPANSION_STANDARD.md`. Gate: `python scripts/validate-expansion.py`. No invented grammar anywhere — standard Bosnian frames only, simplified rather than guessed
- YouTube companions for [@HowtospeakBosnian](https://www.youtube.com/@HowtospeakBosnian)

## Pedagogy locks (Book 1)

- Present tense only (no perfekt / future paradigms)
- Spiral frames + **Say again** warm-up (4 recycled lines) every drafted lesson
- Reviews 7 / 14 / 21 / 30 are frame drills
- Grammar panels keep labels, but open with a chunks-first reminder from the phrase bank in `LESSON_AUTHORING_GUIDE.md`. Rotate wording so panels do not all sound the same. Learner prose avoids semicolons, colons inside sentences, and comma-glued phrase pairs.
- Lesson 0 states that Book 1 teaches ready phrases and present-tense chunks rather than full case tables. Deeper grammar waits for Book 2.
- Public scenes include at least one polite exchange (`molim` / `hvala` / `molim vas`)
- Studio-clean dialogue is OK. Do not add reduced street variants in Book 1.
- **Assessments:** each curriculum section (1–4) has a dedicated three-part section test at `/test/section/N` (match words, missing word, conversation). Book 1 has a final test in the same shape at `/test/final`. Content lives in `content/book1/assessments/`.

## Lesson production plan

**Canonical mold:** Lesson 1 (`content/book1/day-01/`).  
**Authoring guide:** [`content/book1/LESSON_AUTHORING_GUIDE.md`](content/book1/LESSON_AUTHORING_GUIDE.md) — fixed section recipe, video beats, review exceptions, and batch order for Lessons 4–30.

| Batch | Lessons | Status |
|-------|---------|--------|
| Exemplar | 1 | published |
| Aligned | 2–3 | published |
| A | 4–6 | published |
| B | 7 | published |
| C | 8–10 | published |
| D | 11–15 | published |
| E | 16–20 | published |
| F | 21 | published |
| G–H | 22–30 | published |

## Characters

Ana (learner), Emir (guide), Amira (café), Mrvica (cat)

## Night tracker — Book 1

| Lesson | Title | Status | Reviewer notes | YouTube |
|-----|-------|--------|----------------|---------|
| 0 | Zašto bosanski? | published | Orientation live — why Bosnian, etymology, vs HR/SR, speakers, audience; civic Dayton entities (general frame) | |
| 1 | Zdravo, Sarajevo! | published | Live on site | |
| 2 | Ja sam Ana | published | Full draft (biti, introductions, Sebilj) — needs human review | script ready |
| 3 | Brojevi i kahva | published | Full draft (1–20, kahva order, Amira’s) — needs human review | script ready |
| 4 | Porodica Mrvice | published | Full draft (family, moj/moja, café family); civic tripartite Presidency structure only — needs human review | script ready |
| 5 | Gdje je Mostar? | published | Full draft (gdje/ovdje/tamo, u/na/kod, Mostar tease) — needs human review | script ready |
| 6 | Koliko je sati? | published | Time + weekdays; culture widened to Travnik/Una/Neum (not Sarajevo-only) — needs human review | script ready |
| 7 | Ponavljanje | published | Review + Jajce/Blagaj/Počitelj postcards; civic two schools under one roof — needs human review | script ready |
| 8 | Volim burek | published | Full draft (food, volim/ne volim, Livno postcard) — needs human review | script ready |
| 9 | U prodavnici | published | Full draft (shopping, želim, Tuzla market) — needs human review | script ready |
| 10 | Moja soba | published | Full draft (home, imati, Stolac/Radimlja) — needs human review | script ready |
| 11 | Kakvo je vrijeme? | published | Full draft (weather, Trebević/Jahorina, inversion civic) — needs human review | script ready |
| 12 | Idemo u park | published | Full draft (invitations, Vrelo Bosne, 2014 floods civic) — needs human review | script ready |
| 13 | Ljudi iz BiH | published | Full draft (place/language identity, Brčko, district civic) — needs human review | script ready |
| 14 | Ponavljanje | published | Review of Lessons 8 to 13 plus Banja Luka postcards — needs human review | script ready |
| 15 | Desna ili lijeva? | published | Full draft (directions, Latin Bridge/Konjic, landmine civic) — needs human review | script ready |
| 16 | Na autobus | published | Civic locked to Corridor Vc only | script ready |
| 17 | Dobar tek! | published | Civic locked to neighbor dual citizenship only | script ready |
| 18 | Sport i hobiji | published | Civic locked to cantonal universities and private colleges | script ready |
| 19 | Praznici | published | Civic locked to Gulf-funded mosque reconstruction | script ready |
| 20 | Telefonski poziv | published | Civic locked to Southern Interconnection gas deal | script ready |
| 21 | Ponavljanje | published | Section 3 review; civic rural bus loss | script ready |
| 22 | Danas u Travniku | published | Civic winding roads / traffic deaths | script ready |
| 23 | Šta radiš? | published | Civic BHRT Eurovision debt | script ready |
| 24 | Planine i rijeke | published | Civic Jahorina vs Bjelašnica/Igman | script ready |
| 25 | Kod doktora | published | Civic 2013 JMBG baby ID crisis | script ready |
| 26 | Stanovanje | published | Civic returnee pressure in RS | script ready |
| 27 | Posao i škola | published | Civic RS secession challenges | script ready |
| 28 | Mostar napokon! | published | Civic Međugorje / church judgment | script ready |
| 29 | Pisma iz BiH | published | Civic genocide denial | script ready |
| 30 | Završna proslava | published | Civic Night Wolves in RS | script ready |

## Books 2–3

Full 30-lesson outlines written 2026-12-10 — see `content/book2/outline.json` (A2 to B1 past and future storytelling, cases on the road, longer stay) and `content/book3/outline.json` (B1 to B2 register, media, writing, debate, capstone). Opening lessons are being written to the expansion standard in `content/EXPANSION_STANDARD.md`.

## Grammar handbook

Parallel notebook, not Book 2. Title: *How to Speak Bosnian: Grammar*. Lives at `/learn/grammar`. Authoring guide: [`content/grammar/GRAMMAR_AUTHORING_GUIDE.md`](content/grammar/GRAMMAR_AUTHORING_GUIDE.md). Exemplar: Chapter 1.

| Chapter | Title | Status |
|---------|-------|--------|
| 0 | Zašto je teško? / Why this feels hard | **Full rewrite in progress** to `content/EXPANSION_STANDARD.md`. Old stub prose discarded |
| 1 | Zašto je kahva ona? / Why coffee is a she | **Full rewrite in progress**. Gender piles content facts kept, prose and borrowed photos discarded |
| 2–13 | Same Lesson 1 chapter shape | **Full rewrite in progress**. Correctness locks kept from the 2026-10-14 human pass (no Želim Emira self-line, kahvu is accusative never locative, TE Gacko thermal not hydro, pije not piće). No Grammar photo may reuse a Book 1 photo |

## Completed platform work

- [x] Chapter schema + outline
- [x] Lesson UI + kilim theme
- [x] Lesson 1 exemplar (draft)
- [x] Dictionary + progress
- [x] Scribus / YouTube export scripts
- [x] App roadmap + landing CTAs
- [x] Lesson 0 orientation (why Bosnian / etymology / audience)
- [x] Lesson authoring guide (Lesson 1 mold for 4–30)
- [x] Voice recording portal (shared password, 4 voices 2F/2M) + S3/CloudFront audio + lesson tap-to-play
- [x] Pedagogy upgrades: Čuj Bosnu authenticListen, quiz remediation links, speak-check (Transcribe+Nova), review deck, can-do checks, listen-first vocab
- [x] Recorder trim + accept-before-upload (Female 1 = vocab, Male 1 = male parts, F2/M2 if needed)
- [x] Lessons 8–10 full drafts (food, shop, home)
- [x] Lessons 11–15 full drafts (weather, park, people, review, directions)
- [x] Lessons 16–20 full drafts (bus, restaurant, hobbies, holidays, phone)
- [x] Lessons 21–30 full drafts (review through finale)
- [x] Book 1 Lessons 0–30 marked published on the site
- [x] About, Privacy, sitemap.xml for Search Console / AdSense
- [x] AdSense "low value content" fixes: build-time prerender of every sitemap URL (per-page title, description, canonical) + CloudFront URL rewrite; Contact page; working mailto contact form; Books 2/3 placeholders removed
- [ ] Deploy and confirm live pages return prerendered HTML, then request AdSense review (wait ~2 weeks)

## Voice recording

- Private studio: `recorder/` (iPhone Safari MediaRecorder → trim start/end → playback → accept → S3)
- Exclusive queues: Female 1 = vocab + Ana + narrator; Male 1 = Emir; Female 2 = Amira; Male 2 = shopkeeper + Mrvica
- Playback: click vocab / dialogue in `LessonShell`
- Ops doc: [`docs/VOICE-RECORDING.md`](docs/VOICE-RECORDING.md)
- Shared password: `GornjiVakuf` — apply Terraform, share recorder URL with voice talents
