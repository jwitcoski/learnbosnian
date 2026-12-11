import type { Assessment, AssessmentIndex } from "../types/assessment";
import assessmentIndex from "./book1/assessments/index.json";
import section1 from "./book1/assessments/section-1.json";
import section2 from "./book1/assessments/section-2.json";
import section3 from "./book1/assessments/section-3.json";
import section4 from "./book1/assessments/section-4.json";
import finalTest from "./book1/assessments/final.json";
import assessmentIndex2 from "./book2/assessments/index.json";
import b2Section1 from "./book2/assessments/section-1.json";
import b2Section2 from "./book2/assessments/section-2.json";
import b2Section3 from "./book2/assessments/section-3.json";
import b2Section4 from "./book2/assessments/section-4.json";
import b2FinalTest from "./book2/assessments/final.json";
import assessmentIndex3 from "./book3/assessments/index.json";
import b3Section1 from "./book3/assessments/section-1.json";
import b3Section2 from "./book3/assessments/section-2.json";
import b3Section3 from "./book3/assessments/section-3.json";
import b3Section4 from "./book3/assessments/section-4.json";
import b3FinalTest from "./book3/assessments/final.json";

const byId: Record<string, Assessment> = {
  "section-1": section1 as Assessment,
  "section-2": section2 as Assessment,
  "section-3": section3 as Assessment,
  "section-4": section4 as Assessment,
  final: finalTest as Assessment,
};

export function getAssessmentIndex(): AssessmentIndex {
  return assessmentIndex as AssessmentIndex;
}

export function getAssessment(id: string): Assessment | undefined {
  return byId[id];
}

export function getSectionTest(section: number): Assessment | undefined {
  return byId[`section-${section}`];
}

export function getFinalTest(): Assessment | undefined {
  return byId.final;
}

export function listAssessments(): Assessment[] {
  const idx = getAssessmentIndex();
  return [...idx.sectionTests.map((id) => byId[id]), byId[idx.finalTest]].filter(
    Boolean
  );
}

const book2ById: Record<string, Assessment> = {
  "book2-section-1": b2Section1 as Assessment,
  "book2-section-2": b2Section2 as Assessment,
  "book2-section-3": b2Section3 as Assessment,
  "book2-section-4": b2Section4 as Assessment,
  "book2-final": b2FinalTest as Assessment,
};

const book3ById: Record<string, Assessment> = {
  "book3-section-1": b3Section1 as Assessment,
  "book3-section-2": b3Section2 as Assessment,
  "book3-section-3": b3Section3 as Assessment,
  "book3-section-4": b3Section4 as Assessment,
  "book3-final": b3FinalTest as Assessment,
};

const byBookId: Record<number, Record<string, Assessment>> = {
  2: book2ById,
  3: book3ById,
};

export function getBookAssessmentIndex(book: number): AssessmentIndex {
  if (book === 2) return assessmentIndex2 as AssessmentIndex;
  if (book === 3) return assessmentIndex3 as AssessmentIndex;
  return getAssessmentIndex();
}

export function getBookAssessment(
  book: number,
  id: string
): Assessment | undefined {
  if (book === 1) return getAssessment(id);
  return byBookId[book]?.[id];
}

export function getBookSectionTest(
  book: number,
  section: number
): Assessment | undefined {
  if (book === 1) return getSectionTest(section);
  return byBookId[book]?.[`book${book}-section-${section}`];
}

export function getBookFinalTest(book: number): Assessment | undefined {
  if (book === 1) return getFinalTest();
  return byBookId[book]?.[`book${book}-final`];
}
