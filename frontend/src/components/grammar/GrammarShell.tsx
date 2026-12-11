import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { QuizQuestion } from "../../types/chapter";
import type {
  GrammarChapter,
  GrammarImage,
  GrammarSlot,
  GrammarTryItem,
} from "../../types/grammar";
import { getGrammarChapter, canViewGrammarChapter } from "../../data/loadGrammar";
import { grammarImageRefFor } from "../../lib/imageRef";
import { useClipAudio } from "../../hooks/useClipAudio";
import {
  collectGrammarSpokenLines,
  grammarDialogueClipId,
  grammarVocabClipId,
} from "../../lib/audioClips";
import {
  getSpeakAttempts,
  incrementSpeakAttempts,
  SPEAK_ATTEMPTS_PER_LESSON,
} from "../../hooks/useReviewDeck";
import SpeakPractice from "../lesson/SpeakPractice";
import PuzzleGame from "../lesson/PuzzleGame";
import PracticeList from "../lesson/PracticeList";
import {
  ChoiceButton,
  ChoiceRow,
  Credit,
  DayNav,
  DayNavLink,
  Dialogue,
  GoalList,
  GrammarCaption,
  GrammarTable,
  HeroBand,
  LessonFigure,
  LessonPage,
  Line,
  NerdBox,
  Panel,
  PrimaryButton,
  SectionDivider,
  VocabCard,
  VocabGrid,
} from "../lesson/styles";

function pickGrammarSpeakTargets(chapter: GrammarChapter): number[] {
  const lines = chapter.conversation?.lines || chapter.look?.items || [];
  const listed = (chapter.speakTargets || []).filter(
    (i) => Number.isInteger(i) && i >= 0 && i < lines.length
  );
  if (listed.length) return listed.slice(0, 3);
  const idxs: number[] = [];
  for (let i = 0; i < lines.length && idxs.length < 3; i += 1) {
    const sp = (lines[i].speaker || "").toLowerCase();
    if (sp === "narrator" || sp === "mrvica") continue;
    idxs.push(i);
  }
  return idxs;
}

function findImage(chapter: GrammarChapter, id?: string): GrammarImage | null {
  if (!id) return null;
  return chapter.images.find((img) => img.id === id) || null;
}

function grammarAttrHash(ref: string, chapterNum: number, id: string) {
  return `/attributions#${
    ref || `grammar-ch-${String(chapterNum).padStart(2, "0")}-${id}`
  }`;
}

function SlotBody({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\n+/).map((para, i) => (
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
      <SlotBody text={text} />
    </div>
  );
}

function GrammarImageFigure({
  chapter,
  image,
}: {
  chapter: GrammarChapter;
  image: GrammarImage;
}) {
  const src = image?.localPath || image?.sourceUrl;
  if (!src) return null;
  const ref = grammarImageRefFor(chapter, image.id);
  return (
    <LessonFigure>
      <div className="frame">
        <img src={src} alt={image.alt || image.credit || image.id} />
      </div>
      {image.grammarCaption ? (
        <GrammarCaption>{image.grammarCaption}</GrammarCaption>
      ) : null}
      <Credit as="figcaption">
        <Link to={grammarAttrHash(ref, chapter.chapter, image.id)}>
          {ref ? <span className="ref">{ref}</span> : null}
          {image.credit}
        </Link>
      </Credit>
    </LessonFigure>
  );
}

function TalkSlot({
  slot,
  children,
}: {
  slot: GrammarSlot;
  children?: ReactNode;
}) {
  return (
    <Panel>
      <h2>{slot.heading}</h2>
      <SlotBody text={slot.body} />
      <BosnianTwin text={slot.bodyBs} />
      {slot.table ? (
        <GrammarTable>
          <thead>
            <tr>
              {slot.table.headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slot.table.rows.map((row) => (
              <tr key={row.join("|")}>
                {row.map((cell, i) => (
                  <td key={`${cell}-${i}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </GrammarTable>
      ) : null}
      {children}
    </Panel>
  );
}

function TryList({ items }: { items: GrammarTryItem[] }) {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState(false);

  return (
    <div>
      {items.map((item) => {
        const choice = picked[item.id];
        return (
          <div key={item.id} style={{ marginBottom: "1.25rem" }}>
            <p style={{ marginBottom: "0.25rem", fontWeight: 600 }}>
              {item.prompt}
            </p>
            <ChoiceRow>
              {item.options.map((opt, i) => {
                let state: "idle" | "correct" | "wrong" | "missed" = "idle";
                if (revealed) {
                  if (i === item.correctIndex) state = "correct";
                  else if (choice === i) state = "wrong";
                }
                return (
                  <ChoiceButton
                    key={opt}
                    type="button"
                    $state={state}
                    onClick={() => {
                      setPicked({ ...picked, [item.id]: i });
                      if (revealed) setRevealed(false);
                    }}
                  >
                    {opt}
                  </ChoiceButton>
                );
              })}
            </ChoiceRow>
            {revealed && (
              <p
                style={{
                  margin: "0.15rem 0 0",
                  color:
                    choice === item.correctIndex
                      ? "var(--color-sage)"
                      : "var(--color-crimson)",
                  fontWeight: 600,
                }}
              >
                {choice === item.correctIndex
                  ? item.explanation || "Yes."
                  : `No. ${item.explanation || ""}`.trim()}
              </p>
            )}
          </div>
        );
      })}
      <PrimaryButton type="button" onClick={() => setRevealed(true)}>
        Check
      </PrimaryButton>
    </div>
  );
}

function QuickCheck({
  title,
  questions,
  passPercent,
}: {
  title: string;
  questions: QuizQuestion[];
  passPercent?: number;
}) {
  const pass = passPercent || 70;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{
    percent: number;
    passed: boolean;
    correct: number;
  } | null>(null);

  if (!questions.length) return null;

  return (
    <Panel id={`check-${title.replace(/\s+/g, "-").toLowerCase()}`}>
      <h2>{title}</h2>
      {questions.map((q, qi) => (
        <div key={q.id} style={{ marginBottom: "1.35rem" }}>
          <p style={{ fontWeight: 600, marginBottom: "0.4rem" }}>
            {qi + 1}. {q.question}
          </p>
          <ChoiceRow>
            {q.options.map((opt, i) => {
              let state: "idle" | "correct" | "wrong" | "missed" = "idle";
              if (result) {
                if (i === q.correctIndex) state = "correct";
                else if (answers[q.id] === i) state = "wrong";
              }
              return (
                <ChoiceButton
                  key={opt}
                  type="button"
                  $state={state}
                  onClick={() => {
                    setAnswers({ ...answers, [q.id]: i });
                    if (result) setResult(null);
                  }}
                >
                  {opt}
                </ChoiceButton>
              );
            })}
          </ChoiceRow>
          {result && q.explanation ? (
            <p
              style={{
                margin: "0.35rem 0 0",
                color: "var(--color-muted)",
                fontSize: "0.95rem",
              }}
            >
              {q.explanation}
            </p>
          ) : null}
        </div>
      ))}
      <PrimaryButton
        type="button"
        onClick={() => {
          const correct = questions.filter(
            (q) => answers[q.id] === q.correctIndex
          ).length;
          const percent = Math.round((correct / questions.length) * 100);
          setResult({
            percent,
            passed: percent >= pass,
            correct,
          });
        }}
      >
        Check
      </PrimaryButton>
      {result ? (
        <p style={{ marginTop: "0.85rem", fontWeight: 700 }}>
          {result.correct} of {questions.length}. {result.percent}%.{" "}
          {result.passed ? "Good." : "Look back at the piles and try again."}
        </p>
      ) : null}
    </Panel>
  );
}

type Props = { chapter: GrammarChapter };

export default function GrammarShell({ chapter }: Props) {
  const hero = findImage(chapter, chapter.imageSlots.hero);
  const afterPattern = findImage(chapter, chapter.imageSlots.afterPattern);
  const afterNerd = findImage(chapter, chapter.imageSlots.afterNerd);
  const prev = getGrammarChapter(chapter.chapter - 1);
  const nextDraft = getGrammarChapter(chapter.chapter + 1);
  const prevOpen = prev ? canViewGrammarChapter(prev) : false;
  const nextOpen = nextDraft ? canViewGrammarChapter(nextDraft) : false;
  const heroRef = hero ? grammarImageRefFor(chapter, hero.id) : "";
  const spokenLines = useMemo(
    () => collectGrammarSpokenLines(chapter),
    [chapter]
  );
  const vocab = chapter.vocabulary || [];
  const knownLine = chapter.knownLine;
  const speakTargets = useMemo(
    () => pickGrammarSpeakTargets(chapter),
    [chapter]
  );
  const attemptKey = `grammar-${chapter.chapter}`;
  const [attemptsUsed, setAttemptsUsed] = useState(() =>
    getSpeakAttempts(attemptKey)
  );
  const attemptsLeft = Math.max(0, SPEAK_ATTEMPTS_PER_LESSON - attemptsUsed);
  const {
    playClip,
    playingId,
    missing,
    rate,
    loop,
    setPlaybackRate,
    setLooping,
  } = useClipAudio();

  const playSpoken = (bosnian: string) => {
    const index = spokenLines.findIndex(
      (line) => line.bosnian.trim().toLowerCase() === bosnian.trim().toLowerCase()
    );
    if (index < 0) return;
    playClip(grammarDialogueClipId(chapter.chapter, index), { loop, rate });
  };

  if (chapter.beats?.length) {
    const video = (chapter.resources || []).find((item) => item.url);
    const goals = chapter.learningGoals;
    // First beat/slot in page order wins an image id; hero claims first.
    const beatSeenIds = new Set<string>();
    if (hero?.id) beatSeenIds.add(hero.id);
    const claimBeatImage = (img: GrammarImage | null | undefined) => {
      if (!img || beatSeenIds.has(img.id)) return false;
      beatSeenIds.add(img.id);
      return true;
    };
    return (
      <LessonPage>
        <p>
          <Link to="/learn/grammar">← Grammar</Link>
        </p>
        <HeroBand>
          {hero?.localPath && (
            <div className="hero-media">
              <img src={hero.localPath} alt={hero.alt || chapter.title} />
            </div>
          )}
          <div className="hero-copy">
            <div className="meta">
              Chapter {chapter.chapter} · ~{chapter.estimatedMinutes || 40} min
            </div>
            <h1>{chapter.title}</h1>
            <p className="meta">
              {chapter.titleEn}. {chapter.theme}
            </p>
          </div>
        </HeroBand>
        {hero && (
          <>
            {hero.grammarCaption ? (
              <GrammarCaption>{hero.grammarCaption}</GrammarCaption>
            ) : null}
            <Credit>
              <Link to={grammarAttrHash(heroRef, chapter.chapter, hero.id)}>
                {heroRef ? <span className="ref">{heroRef}</span> : null}
                {hero.credit}
              </Link>
            </Credit>
          </>
        )}
        {chapter.beats.map((beat, index) => {
          const image = findImage(chapter, beat.imageId);
          if (beat.kind === "goals" && goals) {
            return (
              <Panel key={index} id="goals">
                <h2>Lesson goals</h2>
                <h3>Vocabulary</h3>
                <GoalList>
                  {goals.vocabulary.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </GoalList>
                <h3>Grammar</h3>
                <GoalList>
                  {goals.grammar.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </GoalList>
                <h3>Culture</h3>
                <GoalList>
                  {goals.culture.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </GoalList>
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "video") {
            return (
              <Panel key={index} id="video">
                <SectionDivider />
                <h2>Watch the companion video</h2>
                <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
                  Watch when you can, then come back for the words and practice
                  on this page.
                </p>
                {video ? (
                  <p>
                    <a href={video.url} target="_blank" rel="noreferrer">
                      {video.label}
                    </a>
                    {video.note ? `. ${video.note}` : ""}
                  </p>
                ) : (
                  <p>The companion video is not posted yet.</p>
                )}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "light") {
            return (
              <Panel key={index}>
                <SectionDivider />
                <h2>{beat.title}</h2>
                {(beat.body || "").split(/\n\n+/).filter(Boolean).map((para) => (
                  <p key={para.slice(0, 24)}>{para}</p>
                ))}
                <BosnianTwin text={beat.bodyBs} />
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "vocab") {
            return (
              <Panel key={index} id="vocab">
                <SectionDivider />
                <h2>Lesson vocabulary</h2>
                <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
                  Tap a word to hear it.
                </p>
                <VocabGrid>
                  {vocab.map((v) => {
                    const clipId = grammarVocabClipId(chapter.chapter, v.bosnian);
                    const isPlaying = playingId === clipId;
                    const isMissing = Boolean(missing[clipId]);
                    return (
                      <VocabCard
                        key={v.bosnian}
                        type="button"
                        onClick={() => {
                          if (!isMissing) playClip(clipId, { loop, rate });
                        }}
                        data-playing={isPlaying ? "true" : "false"}
                        data-missing={isMissing ? "true" : "false"}
                        aria-label={`Play pronunciation for ${v.bosnian}`}
                      >
                        <div className="bs">{v.bosnian}</div>
                        <div className="en">{v.english}</div>
                        <div className="listen">
                          {isPlaying ? "Playing…" : isMissing ? "Audio soon" : "Tap to hear"}
                        </div>
                      </VocabCard>
                    );
                  })}
                </VocabGrid>
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "grammar") {
            return (
              <Panel key={index} id="grammar">
                <SectionDivider />
                <h2>Grammar</h2>
                {(chapter.grammar || []).map((g) => {
                  const gImg = findImage(chapter, g.imageId);
                  return (
                    <div key={g.title} style={{ marginBottom: "1.25rem" }}>
                      {g.title ? <h3>{g.title}</h3> : null}
                      {g.explanation.split(/\n\n+/).map((para) => (
                        <p key={para.slice(0, 24)}>{para}</p>
                      ))}
                      <BosnianTwin text={g.explanationBs} />
                      {g.examples ? (
                        <GoalList>
                          {g.examples.map((ex) => (
                            <li key={ex.bosnian}>
                              <strong>{ex.bosnian}</strong> {ex.english}
                            </li>
                          ))}
                        </GoalList>
                      ) : null}
                      {gImg && claimBeatImage(gImg) ? (
                        <GrammarImageFigure chapter={chapter} image={gImg} />
                      ) : null}
                    </div>
                  );
                })}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "sayAgain" && chapter.sayAgain?.lines?.length) {
            return (
              <Panel key={index} id="say-again">
                <SectionDivider />
                <h2>{chapter.sayAgain.title || "Say again"}</h2>
                {chapter.sayAgain.intro ? <p>{chapter.sayAgain.intro}</p> : null}
                <GoalList>
                  {chapter.sayAgain.lines.map((line) => (
                    <li key={line.bosnian}>
                      <strong>{line.bosnian}</strong> {line.english}
                    </li>
                  ))}
                </GoalList>
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "lesson") {
            const block = (chapter.lessonBlocks || []).find(
              (item) => item.id === beat.blockId
            );
            if (!block) return null;
            const blockImg = findImage(chapter, block.imageId);
            return (
              <Panel key={index} id={`lesson-${block.id}`}>
                <SectionDivider />
                <h2>{block.title}</h2>
                {block.body.split(/\n\n+/).map((para) => (
                  <p key={para.slice(0, 24)}>{para}</p>
                ))}
                <BosnianTwin text={block.bodyBs} />
                {block.tips?.length ? (
                  <GoalList>
                    {block.tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </GoalList>
                ) : null}
                {blockImg && claimBeatImage(blockImg) ? (
                  <GrammarImageFigure chapter={chapter} image={blockImg} />
                ) : null}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "sectionQuiz") {
            const quiz = (chapter.sectionQuizzes || []).find(
              (item) => item.id === beat.quizId
            );
            if (!quiz) return null;
            return (
              <div key={index}>
                <SectionDivider />
                <QuickCheck title={quiz.title} questions={quiz.questions} />
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </div>
            );
          }
          if (beat.kind === "conversation" && chapter.conversation?.lines?.length) {
            const convImg = findImage(chapter, chapter.conversation.imageId);
            return (
              <Panel key={index} id="conversation">
                <SectionDivider />
                <h2>{chapter.conversation.title}</h2>
                <p style={{ color: "var(--color-muted)" }}>
                  {chapter.conversation.setting}
                </p>
                {convImg && claimBeatImage(convImg) ? (
                  <GrammarImageFigure chapter={chapter} image={convImg} />
                ) : null}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
                <Dialogue>
                  {chapter.conversation.lines.map((item, i) => (
                    <Line key={`${item.speaker}-${i}`} $speaker={item.speaker}>
                      <div className="speaker">{item.speaker}</div>
                      <div className="bs">{item.bosnian}</div>
                      <div className="en">{item.english}</div>
                    </Line>
                  ))}
                </Dialogue>
              </Panel>
            );
          }
          if (beat.kind === "practice" && chapter.practice?.length) {
            return (
              <Panel key={index} id="practice">
                <SectionDivider />
                <h2>Practice</h2>
                <PracticeList items={chapter.practice} />
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "funFacts" && chapter.funFacts?.length) {
            return (
              <Panel key={index} id="fun-facts">
                <SectionDivider />
                <h2>Fun facts</h2>
                {chapter.funFacts.map((fact) => {
                  const factImg = findImage(chapter, fact.imageId);
                  return (
                    <div key={fact.title}>
                      <h3>{fact.title}</h3>
                      {fact.body.split(/\n\n+/).map((para) => (
                        <p key={para.slice(0, 24)}>{para}</p>
                      ))}
                      <BosnianTwin text={fact.bodyBs} />
                      {factImg && claimBeatImage(factImg) ? (
                        <GrammarImageFigure
                          chapter={chapter}
                          image={factImg}
                        />
                      ) : null}
                    </div>
                  );
                })}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "picture" && image) {
            return (
              <Panel key={index}>
                <SectionDivider />
                <h2>{beat.title || "Picture"}</h2>
                {(beat.body || "").split(/\n\n+/).filter(Boolean).map((para) => (
                  <p key={para.slice(0, 24)}>{para}</p>
                ))}
                {claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "game" && chapter.puzzles?.[0]) {
            return (
              <Panel key={index} id="game">
                <SectionDivider />
                <h2>Practice game</h2>
                <PuzzleGame puzzle={chapter.puzzles[0]} />
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "review" && chapter.quickReview) {
            return (
              <Panel key={index} id="review">
                <SectionDivider />
                <h2>{chapter.quickReview.title}</h2>
                {chapter.quickReview.body.split(/\n\n+/).map((para) => (
                  <p key={para.slice(0, 24)}>{para}</p>
                ))}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "resources") {
            const links = chapter.resources || [];
            return (
              <Panel key={index} id="resources">
                <SectionDivider />
                <h2>More resources</h2>
                {links.length ? (
                  <GoalList>
                    {links.map((item) => (
                      <li key={item.label}>
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noreferrer">
                            {item.label}
                          </a>
                        ) : (
                          item.label
                        )}
                        {item.note ? `. ${item.note}` : ""}
                      </li>
                    ))}
                  </GoalList>
                ) : (
                  <p>More resources are not posted yet.</p>
                )}
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </Panel>
            );
          }
          if (beat.kind === "quiz") {
            return (
              <div key={index}>
                <SectionDivider />
                <QuickCheck
                  title={chapter.quiz.title || "Lesson quiz"}
                  questions={chapter.quiz.questions || []}
                  passPercent={chapter.quiz.passPercent}
                />
                {image && claimBeatImage(image) ? (
                  <GrammarImageFigure chapter={chapter} image={image} />
                ) : null}
              </div>
            );
          }
          if (image && claimBeatImage(image)) {
            return (
              <Panel key={index}>
                <SectionDivider />
                {beat.title ? <h2>{beat.title}</h2> : null}
                {(beat.body || "").split(/\n\n+/).filter(Boolean).map((para) => (
                  <p key={para.slice(0, 24)}>{para}</p>
                ))}
                <BosnianTwin text={beat.bodyBs} />
                <GrammarImageFigure chapter={chapter} image={image} />
              </Panel>
            );
          }
          return null;
        })}
        {afterPattern && claimBeatImage(afterPattern) ? (
          <Panel>
            <SectionDivider />
            <GrammarImageFigure chapter={chapter} image={afterPattern} />
          </Panel>
        ) : null}
        {afterNerd && claimBeatImage(afterNerd) ? (
          <Panel>
            <SectionDivider />
            <GrammarImageFigure chapter={chapter} image={afterNerd} />
          </Panel>
        ) : null}
        <SectionDivider />
        <Panel>
          <h2>Next</h2>
          <p>{chapter.next.body}</p>
        </Panel>
        <DayNav>
          {prevOpen && prev ? (
            <DayNavLink to={`/learn/grammar/${prev.chapter}`}>
              ← Chapter {prev.chapter}
            </DayNavLink>
          ) : (
            <Link to="/learn/grammar">← All chapters</Link>
          )}
          {nextOpen && nextDraft ? (
            <DayNavLink $primary to={`/learn/grammar/${nextDraft.chapter}`}>
              Chapter {nextDraft.chapter} →
            </DayNavLink>
          ) : (
            <span className="soon">Next chapter is not up yet</span>
          )}
        </DayNav>
      </LessonPage>
    );
  }

  // Non-beats page order claims: hero, culture, grammar bites, lesson
  // blocks, conversation, fun facts, then afterPattern/afterNerd. Slots
  // reuse the same image id in the data (e.g. culture == hero), so the
  // first claim wins and later duplicates are not rendered again.
  const nbSeenIds = new Set<string>();
  if (hero?.id) nbSeenIds.add(hero.id);
  const claimNbImage = (img: GrammarImage | null | undefined) => {
    if (!img || nbSeenIds.has(img.id)) return false;
    nbSeenIds.add(img.id);
    return true;
  };
  const cultureImage = findImage(
    chapter,
    chapter.culture?.imageId || undefined
  );
  const showCultureImage = claimNbImage(cultureImage);
  const grammarImageShow = (chapter.grammar || []).map((g) =>
    claimNbImage(findImage(chapter, g.imageId))
  );
  const blockImageShow = (chapter.lessonBlocks || []).map((b) =>
    claimNbImage(findImage(chapter, b.imageId))
  );
  const conversationImage = findImage(
    chapter,
    chapter.conversation?.imageId || undefined
  );
  const showConversationImage = claimNbImage(conversationImage);
  const funFactImageShow = (chapter.funFacts || []).map((f) =>
    claimNbImage(findImage(chapter, f.imageId))
  );
  const showAfterPattern = claimNbImage(afterPattern);
  const showAfterNerd = claimNbImage(afterNerd);
  const patternSectionRendered =
    !chapter.lessonBlocks?.length && !!chapter.pattern;
  const nerdSectionRendered = !chapter.lessonBlocks?.length && !!chapter.nerd;

  return (
    <LessonPage>
      <p>
        <Link to="/learn/grammar">← Grammar</Link>
      </p>
      <HeroBand>
        {hero?.localPath && (
          <div className="hero-media">
            <img src={hero.localPath} alt={hero.alt || chapter.title} />
          </div>
        )}
        <div className="hero-copy">
          <div className="meta">
            Chapter {chapter.chapter} · ~{chapter.estimatedMinutes || 40} min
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
        <>
          {hero.grammarCaption ? (
            <GrammarCaption>{hero.grammarCaption}</GrammarCaption>
          ) : null}
          <Credit>
            <Link to={grammarAttrHash(heroRef, chapter.chapter, hero.id)}>
              {heroRef ? <span className="ref">{heroRef}</span> : null}
              {hero.credit}
            </Link>
          </Credit>
        </>
      )}

      {chapter.learningGoals ? (
        <Panel id="goals">
          <h2>Chapter goals</h2>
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
      ) : null}

      {chapter.culture ? (
        <>
          <SectionDivider />
          <Panel id="culture">
            <h2>{chapter.culture.title}</h2>
            <p>{chapter.culture.body}</p>
            {cultureImage && showCultureImage ? (
              <GrammarImageFigure chapter={chapter} image={cultureImage} />
            ) : null}
          </Panel>
        </>
      ) : null}

      {chapter.grammar?.length ? (
        <>
          <SectionDivider />
          <Panel id="grammar">
            <h2>Grammar</h2>
            {chapter.grammar.map((g, gi) => {
              const gImg = findImage(chapter, g.imageId);
              return (
                <div key={g.title} style={{ marginBottom: "1.25rem" }}>
                  <h3>{g.title}</h3>
                  <p>{g.explanation}</p>
                  {g.examples ? (
                    <GoalList>
                      {g.examples.map((ex) => (
                        <li key={ex.bosnian}>
                          <strong>{ex.bosnian}</strong> {ex.english}
                        </li>
                      ))}
                    </GoalList>
                  ) : null}
                  {gImg && grammarImageShow[gi] ? (
                    <GrammarImageFigure chapter={chapter} image={gImg} />
                  ) : null}
                </div>
              );
            })}
          </Panel>
        </>
      ) : null}

      {chapter.sayAgain?.lines?.length ? (
        <>
          <SectionDivider />
          <Panel id="say-again">
            <h2>{chapter.sayAgain.title || "Say again"}</h2>
            {chapter.sayAgain.intro ? (
              <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
                {chapter.sayAgain.intro}
              </p>
            ) : null}
            <GoalList>
              {chapter.sayAgain.lines.map((line) => (
                <li key={line.bosnian}>
                  <strong>{line.bosnian}</strong> {line.english}
                </li>
              ))}
            </GoalList>
          </Panel>
        </>
      ) : null}

      {(chapter.lessonBlocks || []).map((block, idx) => {
        const bImg = findImage(chapter, block.imageId);
        return (
          <Panel key={block.id} id={`chapter-${block.id}`}>
            <SectionDivider />
            <h2>{block.title}</h2>
            <p>{block.body}</p>
            {block.tips ? (
              <GoalList>
                {block.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </GoalList>
            ) : null}
            {bImg && blockImageShow[idx] ? (
              <GrammarImageFigure chapter={chapter} image={bImg} />
            ) : null}
            {idx === 0 && chapter.puzzles?.[0] ? (
              <>
                <SectionDivider />
                <PuzzleGame puzzle={chapter.puzzles[0]} />
              </>
            ) : null}
          </Panel>
        );
      })}

      {chapter.conversation?.lines?.length ? (
        <>
          <SectionDivider />
          <Panel id="conversation">
            <h2>{chapter.conversation.title}</h2>
            <p style={{ color: "var(--color-muted)" }}>
              {chapter.conversation.setting}
            </p>
            {conversationImage && showConversationImage ? (
              <GrammarImageFigure
                chapter={chapter}
                image={conversationImage}
              />
            ) : null}
            <Dialogue>
              {chapter.conversation.lines.map((item, i) => {
                const clipId = grammarDialogueClipId(chapter.chapter, i);
                return (
                  <SpokenLine
                    key={`${item.speaker}-${item.bosnian}-${i}`}
                    speaker={item.speaker}
                    bosnian={item.bosnian}
                    english={item.english}
                    clipId={clipId}
                    playingId={playingId}
                    missing={missing}
                    onPlay={() => playClip(clipId, { loop, rate })}
                  >
                    {speakTargets.includes(i) ? (
                      <SpeakPractice
                        day={chapter.chapter}
                        lineIndex={i}
                        bosnian={item.bosnian}
                        english={item.english}
                        vocabulary={vocab.map((word) => word.bosnian)}
                        attemptsLeft={attemptsLeft}
                        onAiAttempt={() =>
                          setAttemptsUsed(incrementSpeakAttempts(attemptKey))
                        }
                      />
                    ) : null}
                  </SpokenLine>
                );
              })}
            </Dialogue>
          </Panel>
        </>
      ) : null}

      {chapter.practice?.length ? (
        <>
          <SectionDivider />
          <Panel id="practice">
            <h2>Practice</h2>
            <PracticeList items={chapter.practice} />
          </Panel>
        </>
      ) : null}

      {chapter.funFacts?.length ? (
        <>
          <SectionDivider />
          <Panel id="fun-facts">
            <h2>Fun facts</h2>
            {chapter.funFacts.map((f, fi) => {
              const fImg = findImage(chapter, f.imageId);
              return (
                <div key={f.title} style={{ marginBottom: "1rem" }}>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                  {fImg && funFactImageShow[fi] ? (
                    <GrammarImageFigure chapter={chapter} image={fImg} />
                  ) : null}
                </div>
              );
            })}
          </Panel>
        </>
      ) : null}

      {chapter.puzzles?.[1] ? (
        <>
          <SectionDivider />
          <Panel id="game">
            <h2>Practice game</h2>
            <PuzzleGame puzzle={chapter.puzzles[1]} />
          </Panel>
        </>
      ) : null}

      {!chapter.lessonBlocks?.length && chapter.whyHere ? (
        <TalkSlot slot={chapter.whyHere} />
      ) : null}
      {!chapter.lessonBlocks?.length && chapter.englishLies ? (
        <>
          <SectionDivider />
          <TalkSlot slot={chapter.englishLies} />
        </>
      ) : null}
      {!chapter.lessonBlocks?.length && knownLine ? (
        <>
          <SectionDivider />
          <TalkSlot slot={knownLine}>
            {knownLine.bosnian ? (
              <SpokenLine
                speaker={knownLine.speaker || "Ana"}
                bosnian={knownLine.bosnian}
                english={knownLine.english || ""}
                clipId={grammarDialogueClipId(
                  chapter.chapter,
                  Math.max(
                    0,
                    spokenLines.findIndex(
                      (line) =>
                        line.bosnian.trim().toLowerCase() ===
                        (knownLine?.bosnian || "").trim().toLowerCase()
                    )
                  )
                )}
                playingId={playingId}
                missing={missing}
                onPlay={() => playSpoken(knownLine?.bosnian || "")}
              />
            ) : null}
          </TalkSlot>
        </>
      ) : null}
      {patternSectionRendered && chapter.pattern ? (
        <>
          <SectionDivider />
          <TalkSlot slot={chapter.pattern}>
            {afterPattern && showAfterPattern ? (
              <GrammarImageFigure chapter={chapter} image={afterPattern} />
            ) : null}
          </TalkSlot>
        </>
      ) : afterPattern && showAfterPattern ? (
        <>
          <SectionDivider />
          <GrammarImageFigure chapter={chapter} image={afterPattern} />
        </>
      ) : null}
      {!chapter.lessonBlocks?.length && chapter.howYouGuess ? (
        <>
          <SectionDivider />
          <TalkSlot slot={chapter.howYouGuess} />
        </>
      ) : null}
      {!chapter.lessonBlocks?.length && chapter.trick ? (
        <>
          <SectionDivider />
          <TalkSlot slot={chapter.trick} />
        </>
      ) : null}
      {nerdSectionRendered && chapter.nerd ? (
        <>
          <SectionDivider />
          <NerdBox>
            <h2>{chapter.nerd.heading}</h2>
            <SlotBody text={chapter.nerd.body} />
          </NerdBox>
          {afterNerd && showAfterNerd ? (
            <GrammarImageFigure chapter={chapter} image={afterNerd} />
          ) : null}
        </>
      ) : afterNerd && showAfterNerd ? (
        <>
          <SectionDivider />
          <GrammarImageFigure chapter={chapter} image={afterNerd} />
        </>
      ) : null}

      {vocab.length ? (
        <>
          <SectionDivider />
          <Panel id="words">
            <h2>Sample words</h2>
            <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
              Tap a word to hear it.
            </p>
            <VocabGrid>
              {vocab.map((v) => {
                const clipId = grammarVocabClipId(chapter.chapter, v.bosnian);
                const isPlaying = playingId === clipId;
                const isMissing = Boolean(missing[clipId]);
                return (
                  <VocabCard
                    key={v.bosnian}
                    type="button"
                    onClick={() => {
                      if (!isMissing) playClip(clipId, { loop, rate });
                    }}
                    data-playing={isPlaying ? "true" : "false"}
                    data-missing={isMissing ? "true" : "false"}
                    aria-label={`Play pronunciation for ${v.bosnian}`}
                  >
                    <div className="bs">{v.bosnian}</div>
                    <div className="en">{v.english}</div>
                    {v.pronunciation ? (
                      <div className="pron">{v.pronunciation}</div>
                    ) : null}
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
          </Panel>
        </>
      ) : null}

      {!chapter.conversation?.lines?.length && chapter.look?.items?.length ? (
        <>
          <SectionDivider />
          <Panel>
            <h2>{chapter.look.heading}</h2>
            <p style={{ color: "var(--color-muted)", marginTop: 0 }}>
              Each line has a speaker. Tap the line to hear it. On some lines
              you can record yourself for a short Speak Check.
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                flexWrap: "wrap",
                marginBottom: "0.75rem",
              }}
            >
              <PrimaryButton type="button" onClick={() => setLooping(!loop)}>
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
              {chapter.look.items.map((item, i) => {
                const index = spokenLines.findIndex(
                  (line) =>
                    line.bosnian.trim().toLowerCase() ===
                    item.bosnian.trim().toLowerCase()
                );
                const clipId = grammarDialogueClipId(
                  chapter.chapter,
                  index < 0 ? i : index
                );
                return (
                  <SpokenLine
                    key={`${item.speaker}-${item.bosnian}-${i}`}
                    speaker={item.speaker}
                    bosnian={item.bosnian}
                    english={item.english}
                    clipId={clipId}
                    playingId={playingId}
                    missing={missing}
                    onPlay={() => playSpoken(item.bosnian)}
                  >
                    {speakTargets.includes(i) ? (
                      <SpeakPractice
                        day={chapter.chapter}
                        lineIndex={i}
                        bosnian={item.bosnian}
                        english={item.english}
                        vocabulary={vocab.map((word) => word.bosnian)}
                        attemptsLeft={attemptsLeft}
                        onAiAttempt={() =>
                          setAttemptsUsed(incrementSpeakAttempts(attemptKey))
                        }
                      />
                    ) : null}
                  </SpokenLine>
                );
              })}
            </Dialogue>
          </Panel>
        </>
      ) : null}

      {!chapter.practice?.length && chapter.try?.items?.length ? (
        <>
          <SectionDivider />
          <Panel>
            <h2>{chapter.try.heading}</h2>
            <TryList items={chapter.try.items} />
          </Panel>
        </>
      ) : null}

      <SectionDivider />
      <QuickCheck
        title={chapter.quiz.title}
        questions={chapter.quiz.questions || []}
        passPercent={chapter.quiz.passPercent}
      />

      <SectionDivider />
      <Panel>
        <h2>Next</h2>
        <p>{chapter.next.body}</p>
      </Panel>

      <DayNav>
        {prevOpen && prev ? (
          <DayNavLink to={`/learn/grammar/${prev.chapter}`}>
            ← Chapter {prev.chapter}
          </DayNavLink>
        ) : (
          <Link to="/learn/grammar">← All chapters</Link>
        )}
        {nextOpen && nextDraft ? (
          <DayNavLink $primary to={`/learn/grammar/${nextDraft.chapter}`}>
            Chapter {nextDraft.chapter} →
          </DayNavLink>
        ) : (
          <span className="soon">Next chapter is not up yet</span>
        )}
      </DayNav>
    </LessonPage>
  );
}

function SpokenLine({
  speaker,
  bosnian,
  english,
  clipId,
  playingId,
  missing,
  onPlay,
  children,
}: {
  speaker: string;
  bosnian: string;
  english: string;
  clipId: string;
  playingId: string | null;
  missing: Record<string, true>;
  onPlay: () => void;
  children?: ReactNode;
}) {
  const isPlaying = playingId === clipId;
  const isMissing = Boolean(missing[clipId]);
  return (
    <Line
      $speaker={speaker}
      data-playing={isPlaying ? "true" : "false"}
      data-missing={isMissing ? "true" : "false"}
      style={{ marginTop: "0.75rem" }}
    >
      <button
        type="button"
        className="play"
        onClick={onPlay}
        aria-label={`Play line by ${speaker}`}
      >
        <div className="speaker">{speaker}</div>
        <div className="bs">{bosnian}</div>
        <div className="en">{english}</div>
        <div className="listen">
          {isPlaying ? "Playing…" : isMissing ? "Audio soon" : "Tap to hear"}
        </div>
      </button>
      {children}
    </Line>
  );
}
