import { Redirect, useParams } from "react-router-dom";
import { getChapter, getBookChapter, canViewChapter } from "../../data/loadChapters";
import LessonShell from "../../components/lesson/LessonShell";
import { LessonPage, Banner } from "../../components/lesson/styles";
import { Link } from "react-router-dom";

const DayPage = () => {
  const { n, book: bookParam } = useParams<{ n: string; book?: string }>();
  const day = Number.parseInt(n, 10);
  const hasBookParam = typeof bookParam !== "undefined";
  const book = hasBookParam ? Number.parseInt(bookParam, 10) : 1;
  const chapter = hasBookParam ? getBookChapter(book, day) : getChapter(day);
  const bookPath =
    hasBookParam && !Number.isNaN(book) && book >= 1
      ? `/learn/book/${book}`
      : "/learn/book/1";

  if (!chapter || Number.isNaN(day)) {
    return <Redirect to={bookPath} />;
  }

  if (!canViewChapter(chapter)) {
    return (
      <LessonPage>
        <Banner>
          Lesson {chapter.day} (<strong>{chapter.title}</strong>) is not live
          yet.
        </Banner>
        <p>{chapter.theme}</p>
        <p>{chapter.storyBeat}</p>
        <Link to={bookPath}>← Back to curriculum</Link>
      </LessonPage>
    );
  }

  return (
    <LessonShell
      key={`${chapter.book || 1}-${chapter.day}`}
      chapter={chapter}
    />
  );
};

export default DayPage;
