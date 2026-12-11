# Expansion standard — all four books

**Books.** Book 1 `content/book1/day-00..30` (A1 present tense). Grammar
`content/grammar/chapter-00..13` (handbook, one system per chapter). Book 2
`content/book2/day-01..30` (A2 to B1, past and future storytelling). Book 3
`content/book3/day-01..30` (B1 to B2, confident conversation and writing).
This standard overrides the word counts in the older per-book guides where
they conflict. Structure, field names, pedagogy locks, and voice rules in
those guides still hold.

## The reader experience target

One lesson is a serious sitting, not a five minute taste. A normal reader
who reads everything, says every line out loud, and finishes honestly
spends about two and a half hours on a normal lesson and about two hours
on a review lesson. The lesson quiz alone takes about twenty minutes.
Section tests and the Book 1 final take about twenty minutes each role
they play, with thirty six questions in three parts of twelve.

## Prose rules, English and Bosnian

- Every teaching body is written in **both** languages. The English body
  carries the explanation for an English reader, and the Bosnian twin
  carries the same teaching in full Bosnian sentences at the level of the
  book. Bosnian twins live in `bodyBs` fields next to their English twins.
- A paragraph has a beginning, a middle, and an ending. Open with the main
  idea in the first sentences, support it with detail in the middle
  sentences, and close with a takeaway the reader can act on.
- No five word sentences in teaching prose. Every sentence in a lesson
  block, culture body, grammar explanation, fun fact, and civic body is a
  full sentence of at least eight words in both languages. Short quoted
  drill lines inside examples and conversation lines are exempt because
  they are things people say, not prose that teaches.
- No em dashes, no en dashes as punctuation, and no semicolons or colons
  inside learner facing sentences. Write two clean sentences instead.
- Latin script only. Standard Bosnian. Book 1 stays present tense.
  Book 2 owns perfective past storytelling and the future. Book 3 owns
  register, media language, and argument. Grammar stays one system per
  chapter with piles before school labels.
- Cast stays Ana, Emir, Amira, and Mrvica the cat. Every Bosnian teaching
  line in dialogue has a speaker. Public scenes keep a polite exchange.

## Counts per normal lesson

| Section | Count in this standard |
|---|---|
| `estimatedMinutes` | 150 normal, 120 review, 60 Lesson 0 style orientation |
| `learningGoals` | 3 bullets each for vocabulary, grammar, and culture |
| `vocabulary` | 16 entries. Each example is a full Bosnian sentence of at least eight words |
| `grammar` | 3 panels. Each explanation is 180 to 260 English words in 2 to 3 paragraphs, plus a Bosnian twin of 130 to 200 words, plus 4 to 6 sayable examples |
| `culture.body` | 280 to 360 English words in 3 paragraphs, plus `culture.bodyBs` of 200 to 260 Bosnian words in 3 paragraphs |
| `lessonBlocks` | A, B, and C. A is the system, B is guided use, C is the story scene in depth. Each body is 260 to 340 English words in 3 paragraphs, plus a Bosnian twin of 190 to 250 words, plus 3 tips |
| `sayAgain` | Exactly 4 recycled lines from earlier lessons |
| `conversation` | 14 lines. Every line is a full sentence of at least eight words in Bosnian and in English, except a single comic Mrvica line. The setting field is a full paragraph of at least 60 words |
| `puzzles` | 2 puzzles with 8 items each |
| `practice` | 18 typed items that force accents where the lesson teaches them |
| `funFacts` | 4 facts. Each body is 130 to 190 English words plus a Bosnian twin of 90 to 140 words |
| `sectionQuiz` | 24 questions. Four options each, taught explanations, a `skill` on every item, pass mark 70. This is the twenty minute quiz |
| `canDoChecks` | 4 checks on every lesson in this standard |
| `dictionaryEntries` | Mirror every vocabulary entry with `day` set |
| `images` | At least 4 brand new images. See the image rules below |
| `authenticListen` | 1 block on Book 1 lessons. Grammar has none |
| `civicContext` | 1 block on Book 1 lessons. Grammar has none |

Review lessons keep the same counts and drill the section frames instead
of opening a new system. Lesson 0 keeps its orientation role and grows to
the same prose standard without the full quiz weight.

Section tests hold 36 questions in three parts of 12. The Book 1 final
holds 48 questions in three parts of 16. Every question carries a full
sentence explanation and a `remediationDay` inside the covered range.

## Image rules, no exceptions

- **No reuse.** A source photo, a source page, and a local PNG path may
  appear in exactly one image entry in exactly one chapter across all
  four books. Grammar does not borrow Book 1 photos. A second lesson on
  the same bridge finds a second photograph of that bridge.
- **Find it fresh.** Every image is found for its own lesson with
  `python scripts/find-image.py --book <book> --num <n> --slot <slot> --query "<place or object>"`.
  The finder searches Wikimedia Commons first, then Openverse, then
  Pexels when `PEXELS_API_KEY` is set, keeps open commercial-use licenses
  only (CC0, CC BY, CC BY-SA, public domain, Pexels License), and
  excludes every source already used in the corpus before it offers
  candidates. Pick by candidate number when the first hit is weak, and
  force a source with `--source openverse` or `--source pexels` when
  Commons has no fresh photo left for a subject.
- **Book color treatment.** The finder runs
  `scripts/polygonize-photo.py --kilim`, which lifts saturation and
  contrast and then quantizes every cell to the kilim palette from
  `frontend/src/styles/theme.ts` (crimson, brown, sage, navy, beige,
  lavender, cream, gold, charcoal) and its tint and shade families. The
  result must still read as the real place. Compare PNG and source side
  by side before keeping it. Nothing invented may enter the picture.
- **Four slots per lesson.** Hero sets `culture.imageId`. Conversation
  sets `conversation.imageId`. Detail is the object that teaches today,
  such as a ticket, a tray, a sign, or a cup. Civic or fun fact is a
  fourth scene that widens the map beyond the lesson town. Grammar
  chapters use hero, a scene, and an object that teaches the system.
- **Captions teach.** `alt` is a full sentence that names the real place
  and what the reader is looking at. Grammar captions stay one complete
  sentence that points at the grammar. Credits and licenses come from
  the finder output and are never typed from memory.
- After applying images, run `node scripts/sync-content.cjs` from the
  repo root so the site data and the attribution register pick them up.

## No invented grammar, no slop

- Every Bosnian sentence must be ordinary, standard, checkable Bosnian.
  If a form is not attested in the published corpus or in standard usage,
  do not invent it, approximate it, or coin a tidy fake rule around it.
- Reuse frames that already live in published Book 1 lessons and in the
  human checked Grammar chapters (Chapter 1 piles, Chapter 2 accusative
  with kahvu never locative, pije the verb and piće the noun, no first
  person self object lines such as Želim Emira). New lessons combine
  proven frames in new scenes before they teach new machinery.
- New machinery enters only where the outlines already assign it and only
  in its standard form: Book 2 perfekt with sam, si, je, smo, ste, su plus
  the -o, -la, -lo participle, future with ću, ćeš, će, hoće, ćemo, ćete,
  će plus the infinitive, and aspect pairs only for pairs that are real
  and common. Book 3 conditional with bi plus the participle and reported
  speech with da. When a sentence needs a form outside that safe set,
  rewrite the sentence with a proven frame instead.
- Bosnian twins must say the same teaching as their English twins. A
  Bosnian paragraph that drifts, omits the point, or hides behind filler
  fails review even when its grammar is correct.
- Sentence length rules are checked by
  `python scripts/validate-expansion.py`. Grammar truth is checked by a
  human reader before publishing. The validator proves shape. Only the
  human reader proves Bosnian.

## Validator

Run `python scripts/validate-expansion.py` before marking any batch done.
It checks counts, bilingual twins, sentence lengths in prose fields,
quiz length, and image uniqueness across the whole corpus. A lesson that
fails the validator is not finished, however good it feels.
