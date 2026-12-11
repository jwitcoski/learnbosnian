import { Link, Redirect, useParams } from "react-router-dom";
import { getFinalTest, getBookFinalTest } from "../../data/loadAssessments";
import AssessmentQuiz from "../../components/lesson/AssessmentQuiz";
import { LessonPage } from "../../components/lesson/styles";

const FinalTestPage = () => {
  const { book: bookParam } = useParams<{ book?: string }>();
  const hasBookParam = typeof bookParam !== "undefined";
  const book = hasBookParam ? Number.parseInt(bookParam, 10) : 1;
  const assessment = hasBookParam
    ? getBookFinalTest(book)
    : getFinalTest();
  const bookPath =
    hasBookParam && !Number.isNaN(book) && book >= 1
      ? `/learn/book/${book}`
      : "/learn/book/1";

  if (!assessment) {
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

export default FinalTestPage;
