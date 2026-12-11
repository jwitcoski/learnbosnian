import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Chapter, ChapterImage } from "../../types/chapter";
import { getChapter, getBookChapter, canViewChapter } from "../../data/loadChapters";
import { imageRefFor } from "../../lib/imageRef";
import { useClipAudio } from "../../hooks/useClipAudio";
import {
  dialogueClipId,
  vocabClipId,
} from "../../lib/audioClips";
import {
  getSpeakAttempts,
  incrementSpeakAttempts,
  SPEAK_ATTEMPTS_PER_LESSON,
} from "../../hooks/useReviewDeck";
import PuzzleGame from "./PuzzleGame";
import PracticeList from "./PracticeList";
import SectionQuiz from "./SectionQuiz";
import AuthenticListenPanel from "./AuthenticListenPanel";
import SpeakPractice from "./SpeakPractice";
import ReviewDeck from "./ReviewDeck";
import CanDoChecklist from "./CanDoChecklist";
import { PrimaryButton } from "./styles";
import {
  Credit,
  Dialogue,
  GoalList,
  HeroBand,
  LessonFigure,
  LessonPage,
  Line,
  Panel,
  SectionDivider,
  VocabCard,
  VocabGrid,
  DayNav,
  DayNavLink,
} from "./styles";

type Props = { chapter: Chapter };

/** Split a body string on blank lines into real paragraphs. */
function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\n+/)
        .filter(Boolean)
        .map((para, i) => (
          <p key={i}>{para}</p>
        ))}
    </>
  );
}

/** Bosnian twin block rendered under its English original. */
function BosnianTwin({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div lang="bs">
      <h3>Na bosanskom</h3>
      <Paragraphs text={text} />
    </div>
  );
}

function attrHash(ref: string, day: number, id: string) {
  return `/attributions#${ref || `book1-day-${String(day).padStart(2, "0")}-${id}`}`;
}

function ChapterImageFigure({
  chapter,
  image,
}: {
  chapter: Chapter;
  image: ChapterImage;
}) {
  if (!image?.localPath) return null;
  const ref = imageRefFor(chapter, image.id);
  const imgStyle = image.objectPosition
    ? { objectPosition: image.objectPosition }
    : undefined;
  return (
    <LessonFigure>
      <div className="frame">
        <img
          src={image.localPath}
          alt={image.alt || image.id}
          style={imgStyle}
        />
      </div>
      <Credit as="figcaption">
        <Link to={attrHash(ref, chapter.day, image.id)}>
          {ref ? <span className="ref">{ref}</span> : null}
          {image.credit}
        </Link>
      </Credit>
    </LessonFigure>
  );
}

function pickSpeakTargets(chapter: Chapter): number[] {
  if (chapter.speakTargets?.length) return chapter.speakTargets.slice(0, 3);
  const lines = chapter.conversation?.lines || [];
  const idxs: number[] = [];
  for (let i = 0; i < lines.length && idxs.length < 3; i += 1) {
    const sp = (lines[i].speaker || "").toLowerCase();
    if (sp === "narrator" || sp === "mrvica") continue;
    idxs.push(i);
  }
  return idxs;
}

export default function LessonShell({ chapter }: Props) {
  const images = chapter.images || [];
  const civicImageId = chapter.civicContext?.imageId || null;
  const conversationImageId = chapter.conversation?.imageId || null;
  const hero =
    images.find((i) => i.id === chapter.culture?.imageId) || images[0];
  // Images wired to a grammar bite or lesson block render in place there;
  // keep them out of the positional culture/mid/extras pools so they are
  // not displaced or duplicated. Empty when the new fields are absent.
  const wiredBlockGrammarIds = new Set<string>();
  (chapter.grammar || []).forEach((g) => {
    if (g.imageId) wiredBlockGrammarIds.add(g.imageId);
  });
  (chapter.lessonBlocks || []).forEach((b) => {
    if (b.imageId) wiredBlockGrammarIds.add(b.imageId);
  });
  const rest = images.filter(
    (i) =>
      i.id !== hero?.id &&
      i.id !== civicImageId &&
      i.id !== conversationImageId &&
      !wiredBlockGrammarIds.has(i.id)
  );
  const cultureImage = rest[0];
  const midImage = rest[1];
  const extraImages = rest.slice(2);
  const funFactImageIds = new Set(
    (chapter.funFacts || [])
      .map((f) => f.imageId)
      .filter((id): id is string => Boolean(id))
  );
  const unassignedExtras = extraImages.filter((i) => !funFactImageIds.has(i.id));
  const imageById = useMemo(() => {
    const map = new Map<string, (typeof images)[number]>();
    images.forEach((img) => map.set(img.id, img));
    return map;
  }, [images]);
  const conversationImage = conversationImageId
    ? images.find((i) => i.id === conversationImageId)
    : undefined;
  // First slot in page order wins a wired image id (grammar bites render
  // before lesson blocks); hero/conversation/civic already claim theirs.
  const claimedImageIds = new Set<string>();
  [hero?.id, civicImageId, conversationImageId].forEach((id) => {
    if (id) claimedImageIds.add(id);
  });
  const claimImageId = (id?: string | null) => {
    if (!id || claimedImageIds.has(id)) return false;
    claimedImageIds.add(id);
    return true;
  };
  const grammarImageShow = (chapter.grammar || []).map((g) =>
    claimImageId(g.imageId)
  );
  const blockImageShow = (chapter.lessonBlocks || []).map((b) =>
    claimImageId(b.imageId)
  );

  const book = chapter.book || 1;
  const lessonHref = (day: number) =>
    book > 1 ? `/learn/book/${book}/lesson/${day}` : `/learn/lesson/${day}`;
  const bookHref = book > 1 ? `/learn/book/${book}` : "/learn/book/1";
  const sectionTestHref = (section: number) =>
    book > 1
      ? `/learn/book/${book}/test/section/${section}`
      : `/test/section/${section}`;
  const finalTestHref =
    book > 1 ? `/learn/book/${book}/test/final` : "/test/final";
  const speakKey: number | string =
    book > 1 ? `${book}-${chapter.day}` : chapter.day;
  const resourceHref = (url: string) => {
    if (book === 1) return url;
    const lessonMatch = url.match(/^\/learn\/lesson\/(\d+)((?:#.*)?)$/);
    if (lessonMatch) {
      return `/learn/book/${book}/lesson/${lessonMatch[1]}${lessonMatch[2]}`;
    }
    if (url === "/learn") return `/learn/book/${book}`;
    return url;
  };

  const prev =
    book > 1
      ? getBookChapter(book, chapter.day - 1)
      : getChapter(chapter.day - 1);
  const next =
    book > 1
      ? getBookChapter(book, chapter.day + 1)
      : getChapter(chapter.day + 1);
  const prevOpen = prev ? canViewChapter(prev) : false;
  const nextOpen = next ? canViewChapter(next) : false;
  const {
    playClip,
    playingId,
    missing,
    rate,
    loop,
    setPlaybackRate,
    setLooping,
  } = useClipAudio();

  const [attemptsUsed, setAttemptsUsed] = useState(() =>
    getSpeakAttempts(speakKey)
  );
  const speakTargets = useMemo(() => pickSpeakTargets(chapter), [chapter]);
  const attemptsLeft = Math.max(0, SPEAK_ATTEMPTS_PER_LESSON - attemptsUsed);

  const videoResource = chapter.resources?.find(
    (r) =>
      /youtube|video|watch/i.test(r.label) ||
      /youtu\.be|youtube\.com/.test(r.url)
  );
  const heroRef = hero ? imageRefFor(chapter, hero.id) : "";

  return (
    <LessonPage>
      <HeroBand>
        {hero?.localPath && (
          <div className="hero-media">
            <img
              src={hero.localPath}
              alt={hero.alt || chapter.title}
              style={
                hero.objectPosition
                  ? { objectPosition: hero.objectPosition }
                  : undefined
              }
            />
          </div>
        )}
        <div className="hero-copy">
          <div className="meta">
            {chapter.day === 0
              ? "Lesson 0 · Orientation"
              : `Lesson ${chapter.day}`}{" "}
            · ~{chapter.estimatedMinutes || 60} min
          </div>
          <h1>{chapter.title}</h1>
          <p className="meta">
            {/[.!?]$/.test(chapter.titleEn)
              ? chapter.titleEn
              : `${chapter.titleEn}.`}{" "}
            {chapter.theme}
          </p>
        </div>
      </HeroBand>
      {hero && (
        <Credit>
          <Link to={attrHash(heroRef, chapter.day, hero.id)}>
            {heroRef ? <span className="ref">{heroRef}</span> : null}
            {hero.credit}
          </Link>
        </Credit>
      )}

      <Panel id="goals">
        <h2>Lesson goals</h2>
        <h3>Vocabulary</h3>
        <GoalList>
          {chapter.learningGoals.vocabulary.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </GoalList>
        <h3>Grammar</h3>
        <GoalList>
          {chapter.learningGoals.grammar.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </GoalList>
        <h3>Culture</h3>
        <GoalList>
          {chapter.learningGoals.culture.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </GoalList>
      </Panel>

      {videoResource && (
        <Panel id="video">
          <SectionDivider />
          <h2>Watch the companion video</h2>
          <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
            Watch when you can, then come back for words, dialogue, and practice
            on this page.
          </p>
          <p>
            <a href={videoResource.url} target="_blank" rel="noreferrer">
              {videoResource.label}
            </a>
            {videoResource.note ? `. ${videoResource.note}` : ""}
          </p>
        </Panel>
      )}

      <SectionDivider />

      {chapter.culture && (
        <Panel id="culture">
          <h2>{chapter.culture.title}</h2>
          <Paragraphs text={chapter.culture.body} />
          <BosnianTwin text={chapter.culture.bodyBs} />
          {cultureImage && (
            <ChapterImageFigure chapter={chapter} image={cultureImage} />
          )}
        </Panel>
      )}

      <SectionDivider />

      <Panel id="vocab">
        <h2>Lesson vocabulary</h2>
        <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
          Tap a word to hear it. Use Loop and slower speed when you want to
          shadow.
        </p>
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            marginBottom: "0.75rem",
          }}
        >
          <PrimaryButton
            type="button"
            onClick={() => setLooping(!loop)}
          >
            Loop: {loop ? "on" : "off"}
          </PrimaryButton>
          <PrimaryButton
            type="button"
            onClick={() => setPlaybackRate(rate === 1 ? 0.75 : 1)}
          >
            Speed: {rate === 1 ? "1×" : "0.75×"}
          </PrimaryButton>
        </div>
        <VocabGrid>
          {chapter.vocabulary.map((v) => {
            const clipId = vocabClipId(book, chapter.day, v.bosnian);
            const isPlaying = playingId === clipId;
            const isMissing = Boolean(missing[clipId]);
            return (
              <VocabCard
                key={v.bosnian}
                type="button"
                onClick={() => {
                  if (!isMissing) {
                    playClip(clipId, { loop, rate });
                  }
                }}
                data-playing={isPlaying ? "true" : "false"}
                data-missing={isMissing ? "true" : "false"}
                aria-label={`Play pronunciation for ${v.bosnian}`}
              >
                <div className="bs">{v.bosnian}</div>
                <div className="en">{v.english}</div>
                {v.pronunciation && (
                  <div className="pron">{v.pronunciation}</div>
                )}
                <div className="listen">
                  {isPlaying
                    ? "Playing…"
                    : isMissing
                    ? "Audio soon"
                    : "Tap to hear"}
                </div>
              </VocabCard>
            );
          })}
        </VocabGrid>
        {midImage && <ChapterImageFigure chapter={chapter} image={midImage} />}
      </Panel>

      <Panel id="grammar">
        <SectionDivider />
        <h2>Grammar</h2>
        {chapter.grammar.map((g, gi) => {
          const gImg = g.imageId ? imageById.get(g.imageId) : undefined;
          return (
            <div key={g.title} style={{ marginBottom: "1.25rem" }}>
              <h3>{g.title}</h3>
              <Paragraphs text={g.explanation} />
              <BosnianTwin text={g.explanationBs} />
              {g.examples && (
                <GoalList>
                  {g.examples.map((ex) => (
                    <li key={ex.bosnian}>
                      <strong>{ex.bosnian}</strong>: {ex.english}
                    </li>
                  ))}
                </GoalList>
              )}
              {gImg && grammarImageShow[gi] && (
                <ChapterImageFigure chapter={chapter} image={gImg} />
              )}
            </div>
          );
        })}
      </Panel>

      {chapter.sayAgain?.lines?.length ? (
        <Panel id="say-again">
          <SectionDivider />
          <h2>{chapter.sayAgain.title || "Say again"}</h2>
          {chapter.sayAgain.intro ? (
            <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
              {chapter.sayAgain.intro}
            </p>
          ) : null}
          <GoalList>
            {chapter.sayAgain.lines.map((line) => (
              <li key={line.bosnian}>
                <strong>{line.bosnian}</strong>: {line.english}
              </li>
            ))}
          </GoalList>
        </Panel>
      ) : null}

      {chapter.lessonBlocks.map((block, idx) => {
        const bImg = block.imageId ? imageById.get(block.imageId) : undefined;
        return (
          <Panel key={block.id} id={`lesson-${block.id}`}>
            <SectionDivider />
            <h2>{block.title}</h2>
            <Paragraphs text={block.body} />
            <BosnianTwin text={block.bodyBs} />
            {block.tips && (
              <GoalList>
                {block.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </GoalList>
            )}
            {bImg && blockImageShow[idx] && (
              <ChapterImageFigure chapter={chapter} image={bImg} />
            )}
            {idx === 0 && chapter.puzzles[0] && (
              <>
                <SectionDivider />
                <PuzzleGame puzzle={chapter.puzzles[0]} />
              </>
            )}
          </Panel>
        );
      })}

      {chapter.conversation && chapter.conversation.lines?.length > 0 && (
        <Panel id="conversation">
          <SectionDivider />
          <h2>{chapter.conversation.title}</h2>
          <p style={{ color: "var(--color-muted)" }}>
            {chapter.conversation.setting}
          </p>
          {conversationImage && (
            <ChapterImageFigure
              chapter={chapter}
              image={conversationImage}
            />
          )}
          <p style={{ color: "var(--color-muted)" }}>
            Play the full scene once. Then tap a line to hear it. On some
            lines you can record yourself for a short Speak Check.
          </p>
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginBottom: "0.75rem",
            }}
          >
            <PrimaryButton
              type="button"
              onClick={() => {
                const first = dialogueClipId(book, chapter.day, 0);
                playClip(first, { loop: false, rate });
              }}
            >
              Play first line
            </PrimaryButton>
            <PrimaryButton
              type="button"
              onClick={() => setLooping(!loop)}
            >
              Loop: {loop ? "on" : "off"}
            </PrimaryButton>
            <PrimaryButton
              type="button"
              onClick={() => setPlaybackRate(rate === 1 ? 0.75 : 1)}
            >
              Speed: {rate === 1 ? "1×" : "0.75×"}
            </PrimaryButton>
          </div>
          <Dialogue>
            {chapter.conversation.lines.map((line, i) => {
              const clipId = dialogueClipId(book, chapter.day, i);
              const isPlaying = playingId === clipId;
              const isMissing = Boolean(missing[clipId]);
              const isSpeak = speakTargets.includes(i);
              return (
                <Line
                  key={`${line.speaker}-${i}`}
                  $speaker={line.speaker}
                  data-playing={isPlaying ? "true" : "false"}
                  data-missing={isMissing ? "true" : "false"}
                >
                  <button
                    type="button"
                    className="play"
                    onClick={() => playClip(clipId, { loop, rate })}
                    aria-label={`Play dialogue line by ${line.speaker}`}
                  >
                    <div className="speaker">{line.speaker}</div>
                    <div className="bs">{line.bosnian}</div>
                    <div className="en">{line.english}</div>
                    <div className="listen">
                      {isPlaying
                        ? "Playing…"
                        : isMissing
                        ? "Audio soon"
                        : "Tap to hear"}
                    </div>
                  </button>
                  {isSpeak && (
                    <SpeakPractice
                      day={chapter.day}
                      lineIndex={i}
                      bosnian={line.bosnian}
                      english={line.english}
                      vocabulary={chapter.vocabulary.map((v) => v.bosnian)}
                      attemptsLeft={attemptsLeft}
                      onAiAttempt={() =>
                        setAttemptsUsed(incrementSpeakAttempts(speakKey))
                      }
                    />
                  )}
                </Line>
              );
            })}
          </Dialogue>
        </Panel>
      )}

      {unassignedExtras.length > 0 && (
        <Panel id="more-photos">
          <SectionDivider />
          <h2>More scenes</h2>
          {unassignedExtras.map((img) => (
            <ChapterImageFigure key={img.id} chapter={chapter} image={img} />
          ))}
        </Panel>
      )}

      {chapter.practice?.length > 0 && (
        <Panel id="practice">
          <SectionDivider />
          <h2>Practice</h2>
          <PracticeList items={chapter.practice} />
        </Panel>
      )}

      {chapter.funFacts?.length > 0 && (
        <Panel id="fun-facts">
          <SectionDivider />
          <h2>Fun facts</h2>
          {chapter.funFacts.map((f) => {
            const factImage = f.imageId ? imageById.get(f.imageId) : undefined;
            return (
              <div key={f.title} style={{ marginBottom: "1rem" }}>
                <h3>{f.title}</h3>
                <Paragraphs text={f.body} />
                <BosnianTwin text={f.bodyBs} />
                {factImage && !wiredBlockGrammarIds.has(factImage.id) && (
                  <ChapterImageFigure chapter={chapter} image={factImage} />
                )}
              </div>
            );
          })}
        </Panel>
      )}

      {chapter.authenticListen && (
        <Panel id="authentic-listen">
          <SectionDivider />
          <h2>{chapter.authenticListen.title}</h2>
          <AuthenticListenPanel block={chapter.authenticListen} />
        </Panel>
      )}

      {chapter.civicContext && (
        <Panel id="civic-context">
          <SectionDivider />
          <h2>Bosnia today</h2>
          <h3>{chapter.civicContext.title}</h3>
          <p>{chapter.civicContext.body}</p>
          {chapter.civicContext.learnMore?.url && (
            <p style={{ marginTop: "0.75rem" }}>
              <a
                href={chapter.civicContext.learnMore.url}
                target="_blank"
                rel="noreferrer"
              >
                {chapter.civicContext.learnMore.label || "Read more"}
              </a>
            </p>
          )}
          {(() => {
            const civicImg = images.find(
              (i) => i.id === chapter.civicContext?.imageId
            );
            return civicImg ? (
              <ChapterImageFigure chapter={chapter} image={civicImg} />
            ) : null;
          })()}
        </Panel>
      )}

      {chapter.puzzles[1] && (
        <Panel id="game">
          <SectionDivider />
          <h2>Practice game</h2>
          <PuzzleGame puzzle={chapter.puzzles[1]} />
        </Panel>
      )}

      <Panel id="review-deck">
        <SectionDivider />
        <ReviewDeck day={chapter.day} lessonVocab={chapter.vocabulary || []} />
      </Panel>

      {chapter.canDoChecks && chapter.canDoChecks.length > 0 && (
        <Panel id="can-do">
          <SectionDivider />
          <CanDoChecklist items={chapter.canDoChecks} />
        </Panel>
      )}

      {chapter.resources?.length > 0 && (
        <Panel id="resources">
          <SectionDivider />
          <h2>More resources</h2>
          <GoalList>
            {chapter.resources.map((r) => (
              <li key={r.url}>
                <a href={resourceHref(r.url)} target="_blank" rel="noreferrer">
                  {r.label}
                </a>
                {r.note ? `. ${r.note}` : ""}
              </li>
            ))}
          </GoalList>
        </Panel>
      )}

      <Panel id="quiz">
        <SectionDivider />
        <h2>Lesson quiz</h2>
        {book === 1 && (
          <p>
            Or open the full-page quiz:{" "}
            <Link to={`/quiz/lesson/${chapter.day}`}>
              Lesson {chapter.day} quiz
            </Link>
          </p>
        )}
        <SectionQuiz chapter={chapter} embedded />
      </Panel>

      {(chapter.day === 7 ||
        chapter.day === 14 ||
        chapter.day === 21 ||
        chapter.day === 30) && (
        <Panel id="section-test">
          <SectionDivider />
          <h2>{chapter.day === 30 ? "Tests" : "Section test"}</h2>
          {chapter.day === 30 ? (
            <>
              <p>
                Finish Section 4 with its section test, then take the Book{" "}
                {book} final covering Lessons 1 to 30.
              </p>
              <p>
                <Link to={sectionTestHref(4)}>Open Section 4 test</Link>
                {" · "}
                <Link to={finalTestHref}>
                  {book > 1
                    ? `Open Book ${book} final test`
                    : "Open Book 1 final test"}
                </Link>
              </p>
            </>
          ) : (
            <>
              <p>
                After this review, take the Section {chapter.section} test
                covering the lessons in this section.
              </p>
              <p>
                <Link to={sectionTestHref(chapter.section)}>
                  Open Section {chapter.section} test
                </Link>
              </p>
            </>
          )}
        </Panel>
      )}

      <Panel id="continue">
        <SectionDivider />
        <h2>Continue</h2>
        <DayNav>
          {prev ? (
            prevOpen ? (
              <DayNavLink to={lessonHref(prev.day)}>
                ← Lesson {prev.day}: {prev.title}
              </DayNavLink>
            ) : (
              <span className="soon">← Lesson {prev.day} · soon</span>
            )
          ) : (
            <Link to={bookHref}>← All lessons</Link>
          )}
          {next ? (
            nextOpen ? (
              <DayNavLink $primary to={lessonHref(next.day)}>
                Lesson {next.day}: {next.title} →
              </DayNavLink>
            ) : (
              <span className="soon">
                Lesson {next.day}: {next.title} · soon
              </span>
            )
          ) : (
            <Link to={bookHref}>Curriculum →</Link>
          )}
        </DayNav>
      </Panel>
    </LessonPage>
  );
}
