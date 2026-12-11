import { Link, Redirect, useParams } from "react-router-dom";
import {
  listChapters,
  listBookChapters,
  book1Outline,
  book2Outline,
  book3Outline,
  canViewChapter,
} from "../../data/loadChapters";
import {
  getFinalTest,
  getBookFinalTest,
  getSectionTest,
  getBookSectionTest,
} from "../../data/loadAssessments";
import {
  getProgress,
  isAssessmentPassed,
} from "../../hooks/useProgress";
import {
  DayTile,
  LessonPage,
  LockedGrid,
  SectionDivider,
} from "../../components/lesson/styles";

const Book = () => {
  const { book: bookParam } = useParams<{ book: string }>();
  const book = Number.parseInt(bookParam, 10);

  if (Number.isNaN(book) || book < 1 || book > 3) {
    return <Redirect to="/learn" />;
  }

  const outline =
    book === 1 ? book1Outline : book === 2 ? book2Outline : book3Outline;
  const chapters = book === 1 ? listChapters() : listBookChapters(book);
  const progress = getProgress();
  const finalTest = book === 1 ? getFinalTest() : getBookFinalTest(book);
  const lessonHref = (day: number) =>
    book === 1 ? `/learn/lesson/${day}` : `/learn/book/${book}/lesson/${day}`;
  const sectionTestHref = (section: number) =>
    book === 1
      ? `/test/section/${section}`
      : `/learn/book/${book}/test/section/${section}`;
  const finalTestHref =
    book === 1 ? "/test/final" : `/learn/book/${book}/test/final`;
  const isDone = (day: number) =>
    book === 1
      ? progress.completedDays.includes(day)
      : Boolean(progress.completedKeys?.includes(`${book}-${day}`));

  return (
    <LessonPage>
      <p>
        <Link to="/learn">← All books</Link>
      </p>
      {book === 1 ? (
        <>
          <h1>Book 1 curriculum</h1>
          <p>
            Start with Lesson 0 (Why Bosnian?). Then follow Ana, Emir, Amira, and
            Mrvica across Bosnia and Herzegovina.
          </p>
          <p>
            Book 1 has Lesson 0 plus Lessons 1 to 30 in four sections. Each section
            ends with a <strong>section test</strong>. After Lesson 30, take the{" "}
            <strong>Book 1 final test</strong>.
          </p>
        </>
      ) : (
        <>
          <h1>{outline.title}</h1>
          <p>{outline.summary}</p>
          <p>
            Book {book} has Lessons 1 to 30 in four sections. Each section
            ends with a <strong>section test</strong>. After Lesson 30, take the{" "}
            <strong>Book {book} final test</strong>.
          </p>
        </>
      )}
      <p>
        <Link to="/dictionary">Dictionary</Link>
        {" · "}
        <Link to={finalTestHref}>Final test</Link>
        {" · "}
        <a
          href="https://www.youtube.com/@HowtospeakBosnian"
          target="_blank"
          rel="noreferrer"
        >
          YouTube
        </a>
      </p>

      <SectionDivider />

      {outline.sections?.map((sec) => {
        const sectionTest =
          sec.section >= 1 && sec.section <= 4
            ? book === 1
              ? getSectionTest(sec.section)
              : getBookSectionTest(book, sec.section)
            : undefined;
        const testPassed = sectionTest
          ? isAssessmentPassed(sectionTest.id, sectionTest.passPercent)
          : false;
        const testScore = sectionTest
          ? progress.assessmentScores?.[sectionTest.id]
          : undefined;

        return (
          <section key={sec.section} style={{ marginBottom: "2rem" }}>
            <h2>
              {sec.section === 0
                ? `Orientation: ${sec.title}`
                : `Section ${sec.section}: ${sec.title}`}
            </h2>
            <p style={{ color: "var(--color-muted)" }}>{sec.focus}</p>
            <LockedGrid>
              {chapters
                .filter((c) => c.section === sec.section)
                .map((c) => {
                  const open = canViewChapter(c);
                  const done = isDone(c.day);
                  const inner = (
                    <>
                      <div className="daynum">
                        Lesson {c.day}
                        {done ? " · done" : open ? "" : " · soon"}
                      </div>
                      <div className="title">{c.title}</div>
                      <div className="theme">
                        {open ? c.theme : `Lesson ${c.day} · coming soon`}
                      </div>
                    </>
                  );
                  if (open) {
                    return (
                      <DayTile
                        key={c.day}
                        as={Link}
                        to={lessonHref(c.day)}
                        $open
                        $done={done}
                      >
                        {inner}
                      </DayTile>
                    );
                  }
                  return (
                    <DayTile key={c.day} as="div" $open={false} $done={false}>
                      {inner}
                    </DayTile>
                  );
                })}
              {sectionTest && (
                <DayTile
                  as={Link}
                  to={sectionTestHref(sec.section)}
                  $open
                  $done={testPassed}
                >
                  <div className="daynum">
                    Section {sec.section} test
                    {testPassed
                      ? " · passed"
                      : typeof testScore === "number"
                        ? ` · ${testScore}%`
                        : ""}
                  </div>
                  <div className="title">{sectionTest.title}</div>
                  <div className="theme">
                    Lessons {sectionTest.coversDays[0]}–
                    {sectionTest.coversDays[sectionTest.coversDays.length - 1]} ·{" "}
                    {sectionTest.passPercent}% to pass
                  </div>
                </DayTile>
              )}
            </LockedGrid>
          </section>
        );
      })}

      {finalTest && (
        <section style={{ marginBottom: "2rem" }}>
          <h2>Book {book} final test</h2>
          <p style={{ color: "var(--color-muted)" }}>{finalTest.intro}</p>
          <LockedGrid>
            <DayTile
              as={Link}
              to={finalTestHref}
              $open
              $done={isAssessmentPassed(finalTest.id, finalTest.passPercent)}
            >
              <div className="daynum">
                Final test
                {isAssessmentPassed(finalTest.id, finalTest.passPercent)
                  ? " · passed"
                  : typeof progress.assessmentScores?.[finalTest.id] ===
                      "number"
                    ? ` · ${progress.assessmentScores[finalTest.id]}%`
                    : ""}
              </div>
              <div className="title">{finalTest.title}</div>
              <div className="theme">
                Lessons 1–30 · {finalTest.questions.length} questions ·{" "}
                {finalTest.passPercent}% to pass
              </div>
            </DayTile>
          </LockedGrid>
        </section>
      )}
    </LessonPage>
  );
};

export default Book;
