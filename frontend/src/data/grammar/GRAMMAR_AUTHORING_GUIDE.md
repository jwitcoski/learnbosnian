# Grammar handbook authoring guide

**Book title:** How to Speak Bosnian: Grammar  
**Exemplar for a nice chapter:** Book 1 Lesson 1 (`content/book1/day-01/chapter.json`)  
**Do not copy** the old notebook shape in Grammar Chapter 1 (`whyHere` / `englishLies` / `Look at these`). That was a stub mold. A grammar chapter should feel like Lesson 1.

Headings on the page say **Chapter N**, not Lesson N and not Day N.

This book is still a grammar handbook. Book 1 is the walk through town. One system per chapter. Same small word set. Kahva. Most. Kuća. Ana. Emir. Pivo. Sarajevo. Auto. More.

**Audience.** Everyday English speakers. Write for a tired spouse who does not study this.

## What you copy from Lesson 1

Copy the **shape** of a nice lesson. Goals board. Culture hook. Fat vocabulary. Grammar panels. Chapter A then Chapter B. A conversation with the cast. Two puzzles. Typed practice. Fun facts. A real quiz. Three pictures.

Do **not** copy Book 1 product extras that belong to the tourist course.

- No civic notes. No Bosnia today. No politics.
- One linguistics aside. See **The grammar name** below.
- No Čuj Bosnu authentic listen.
- No website-only accent-button instructions in JSON.
- Latin script only. Standard Bosnian. No HR/SR sidebars.

Chapter 0 stays the map, like Lesson 0 is orientation. Same voice. Shorter. It is not a seven-job chart.

## Lesson 1 recipe, with grammar names

Fill `content/grammar/chapter-XX/chapter.json` completely before calling it done.

| Section | Count / rule | Notes |
|--------|----------------|-------|
| **Metadata** | `chapter`, `kind`, `title`, `titleEn`, `theme`, `storyBeat`, `status`, `estimatedMinutes: 60` | Titles from outline. One-sentence storyBeat with Ana, Emir, or Amira |
| **learningGoals** | 2–3 bullets each. vocabulary / grammar / culture | No empty goals |
| **vocabulary** | **12–16** entries | Same fields as Lesson 1. Tap-to-hear only |
| **grammar** | **2–3** panels | Chunks-first first sentence. Rotate openers. Sayable examples |
| **culture** | **80–120 words** + `imageId` | Place or café ritual that makes today’s system visible. Full sentences |
| **sayAgain** | **Exactly 4** recycled lines | Prior chapter or Book 1 frames only |
| **lessonBlocks** | **Exactly A + B** | A = today’s system. B = use it in the café or street scene |
| **conversation** | Title, setting, **6–8 lines** | BS + EN. Ana, Emir, Amira. Mrvica may steal one line |
| **puzzles** | **2** | Prefer match + (match or truefalse) |
| **practice** | **6–8** typed items | Force accents when the chapter taught them |
| **funFacts** | **3–4** | Mix. Keep them short. The linguistic detail lives in the aside, not here |
| **quiz** | **8–10** MCQs | Four options. `skill` on each. `passPercent: 70` |
| **speakTargets** | 2–3 indexes into **conversation** lines | Record yourself lives on the dialogue |
| **images** | **3** polygon scenes | Hero = culture. Mid scene. Object that teaches the grammar |
| **next** | Short paragraph | Points at the next chapter. Not a slogan |

Keep `look` / `try` / old notebook slots only as a migration dump until a chapter is rewritten. New writing goes in the Lesson 1 fields.

## Locks (do not skip)

- **One system per chapter.** Gender is not case. Case is not aspect. Name the pile in English first (he, she, leftover). Then the last-letter cheat sheet. Then the Bosnian or school word once, glossed. Do not open with feminine / masculine / neuter. Never imply kahvu is he. The u is a job mark on the same she-word.
- **Thesis, then two or three full support sentences, then a close.** Culture, fun facts, Chapter A, Chapter B, image captions.
- **Every Bosnian line has a speaker.**
- **Block titles** use a period after the letter. `Chapter A. File the coffee.` Not a colon.
- No em dashes. No semicolons. No colons inside learner-facing sentences.
- No can-do, journey, unlock, mental model, you’ve got this.
- **Accusative is not locative.** Kahvu is the want-it job (akuzativ). Never call it locative, lokativ, or “ženski rod s locativom.” Locative waits for in and on.
- **No first-person self-object drills.** Emir never says Želim Emira. Use a third person: Ana želi Emira. Or a see-line: Vidim Emira.
- **Conjugate the verb.** Drinks is pije. Piće is a noun meaning a drink. Check every quiz key against the present-tense chart before save.
- **No model chatter.** Quick review, culture, fun facts, and Chapter A/B stay in textbook English (or a short Bosnian example with a gloss). No mixed AI lecture, no “na primer kad recite,” no Wikimedia credit dumps in learner prose.
- **Geography must be checkable.** Do not invent plants, rivers, dams, or coat-of-arms animals. Gacko’s landmark plant is TE Gacko, a coal-fired thermal station on Gatačko polje. It is not a hydro plant named Zetva on the Bistrica. If you cannot source a town fact, drop the fact.
- **Say again is four spoken lines.** Bosnian plus English. No pile debris glued onto a bare noun. No empty English glosses.

## Chapter A and Chapter B

Same writing rules as Lesson 1 blocks.

- **Chapter A title:** `Chapter A. …` (forms, piles, pattern)
- **Chapter B title:** `Chapter B. …` (use it in today’s scene)
- Body **~100–180 words**, not essays
- **2–3 tips** each
- Teach chunks learners can say today. Full case tables wait.

## The grammar name

One in-depth section per chapter. It sits after Chapter A and Chapter B, once the idea has already been said in everyday words. Same slot family as Bosnia today in Book 1. Bosnia today is the country. This section is the linguistics.

Field: `grammarName` { `title`, `body` }. No image. No learn-more link. Body is three or four short paragraphs, about 180 to 280 words.

- Title names the school term. Chapter 2 is "Nominative and accusative." The present-tense chapter is "Present tense."
- Each term is defined in simple English before it is used. A noun is a word for a person, a place, or a thing. A case is the job that noun is doing in the sentence. A verb is the doing-word. Present means the action is happening now.
- Then say the Bosnian fact in those terms. Use the real labels. Do not hide them, and do not open the chapter with them.
- Coffee, a bridge, or a name appears only as the example of the ending. Do not reteach the scene. Do not order a drink. Do not add culture or politics.

## Quick review template

`quickReview.body` is English plus one or two glossed Bosnian lines. Fill this mold. Do not free-write a lecture.

Say Želim kahvu, not Želim kahva. Kahvu is the want-it form. Schools call that job accusative. Do not call it locative. Then one she-word pair, one still word, and one name in the third person (Ana želi Emira).

## Grammar panels

Open with a chunks-first line from the Book 1 phrase bank. Rotate so two panels in one chapter do not start the same way. Examples are sayable (`To je kahva.`, `Želim kahvu.`).

## Images

Three pictures. They teach the grammar. Caption is one complete sentence. Reuse a Book 1 photo when it is already that object. Credit with Grammar refs `G.1a` and so on.

No civic buildings. No pink and blue gender clipart. No whiteboard stock.
