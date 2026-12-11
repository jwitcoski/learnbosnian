import { Link, Redirect, useParams } from "react-router-dom";
import { getSectionTest, getBookSectionTest } from "../../data/loadAssessments";
import AssessmentQuiz from "../../components/lesson/AssessmentQuiz";
import { LessonPage } from "../../components/lesson/styles";

const SectionTestPage = () => {
  const { n, book: bookParam } = useParams<{ n: string; book?: string }>();
  const section = Number.parseInt(n, 10);
  const hasBookParam = typeof bookParam !== "undefined";
  const book = hasBookParam ? Number.parseInt(bookParam, 10) : 1;
  const assessment = hasBookParam
    ? getBookSectionTest(book, section)
    : getSectionTest(section);
  const bookPath =
    hasBookParam && !Number.isNaN(book) && book >= 1
      ? `/learn/book/${book}`
      : "/learn/book/1";

  if (!assessment || Number.isNaN(section)) {
    return <Redirect to={bookPath} />;
  }

  return (
    <LessonPage>
      <p>
        <Link to={bookPath}>← Curriculum</Link>
      </p>
      <h1>{assessment.titleEn || assessment.title}</h1>
      <AssessmentQuiz assessment={assessment} book={assessment.book || book} />
    </LessonPage>
  );
};

export default SectionTestPage;
