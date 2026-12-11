import type {
  ChapterImage,
  ChapterStatus,
  GrammarBite,
  PracticeItem,
  Puzzle,
  QuizQuestion,
  VocabEntry,
} from "./chapter";

export type GrammarSlot = {
  heading: string;
  body: string;
  /** Bosnian parallel paragraphs for the same slot body. */
  bodyBs?: string;
  speaker?: string;
  bosnian?: string;
  english?: string;
  table?: {
    headers: string[];
    rows: string[][];
  };
};

export type GrammarLookItem = {
  speaker: string;
  bosnian: string;
  english: string;
};

export type GrammarTryItem = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
};

export type GrammarImage = ChapterImage & {
  grammarCaption?: string;
};

export type GrammarChapter = {
  chapter: number;
  kind: "grammar";
  title: string;
  titleEn: string;
  theme: string;
  status: ChapterStatus;
  reviewedAt?: string | null;
  reviewerNotes?: string;
  estimatedMinutes?: number;
  storyBeat?: string;
  learningGoals?: {
    vocabulary: string[];
    grammar: string[];
    culture: string[];
  };
  grammar?: GrammarBite[];
  sayAgain?: {
    title: string;
    intro?: string;
    lines: { bosnian: string; english: string }[];
  };
  culture?: {
    title: string;
    body: string;
    /** Bosnian parallel paragraphs for the same culture body. */
    bodyBs?: string;
    imageId?: string | null;
  };
  lessonBlocks?: {
    id: string;
    title: string;
    body: string;
    /** Bosnian parallel paragraphs for the same block body. */
    bodyBs?: string;
    tips?: string[];
    /** Wired image (id into the chapter's images) shown with this block. */
    imageId?: string;
  }[];
  conversation?: {
    title: string;
    setting: string;
    imageId?: string;
    lines: { speaker: string; bosnian: string; english: string }[];
  };
  puzzles?: Puzzle[];
  practice?: PracticeItem[];
  funFacts?: {
    title: string;
    body: string;
    /** Bosnian parallel paragraphs for the same fun fact. */
    bodyBs?: string;
    imageId?: string;
  }[];
  whyHere?: GrammarSlot;
  englishLies?: GrammarSlot;
  knownLine?: GrammarSlot;
  pattern?: GrammarSlot;
  howYouGuess?: GrammarSlot;
  trick?: GrammarSlot;
  nerd?: GrammarSlot;
  vocabulary?: VocabEntry[];
  /** 0-based indexes into look.items for Speak Check. Default: first few spoken lines. */
  speakTargets?: number[];
  look?: {
    heading: string;
    items: GrammarLookItem[];
  };
  try?: {
    heading: string;
    items: GrammarTryItem[];
  };
  quiz: {
    title: string;
    passPercent?: number;
    questions: QuizQuestion[];
  };
  next: {
    body: string;
    chapter?: number | null;
  };
  imageSlots: {
    hero: string;
    afterPattern?: string;
    afterNerd?: string;
  };
  images: GrammarImage[];
  resources?: { label: string; url: string; note?: string }[];
  quickReview?: { title: string; body: string };
  sectionQuizzes?: {
    id: string;
    title: string;
    questions: QuizQuestion[];
  }[];
  beats?: {
    kind: string;
    title?: string;
    body?: string;
    /** Bosnian parallel paragraphs for light beats. */
    bodyBs?: string;
    imageId?: string;
    blockId?: string;
    quizId?: string;
  }[];
  imagesNeeded?: boolean;
  imageBriefs?: string[];
};

export type GrammarOutlineChapter = {
  chapter: number;
  title: string;
  titleEn: string;
  theme: string;
  status: ChapterStatus;
};

export type GrammarOutline = {
  kind: "grammar";
  title: string;
  titleBs?: string;
  level?: string;
  status?: string;
  summary?: string;
  pedagogy?: string;
  parts: {
    part: number;
    title: string;
    focus: string;
    chapters: number[];
  }[];
  chapters: GrammarOutlineChapter[];
};
