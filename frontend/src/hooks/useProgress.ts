const STORAGE_KEY = "learnbosnian-progress-v1";

export type ProgressState = {
  /** Book 1 completed lesson days (plain numbers; unchanged format). */
  completedDays: number[];
  /** Completed lessons for Books 2+ as `${book}-${day}` (only set for book > 1). */
  completedKeys?: string[];
  quizScores: Record<string, number>;
  /** Scores for section-1..section-4 and final */
  assessmentScores?: Record<string, number>;
  lastDay?: number;
};

function completedKey(book: number, day: number): string {
  return `${book}-${day}`;
}

function quizScoreKey(day: number, book: number): string {
  return book > 1 ? `b${book}-${day}` : String(day);
}

function sortCompletedKeys(keys: string[]): string[] {
  return keys.sort((a, b) => {
    const [bookA, dayA] = a.split("-").map(Number);
    const [bookB, dayB] = b.split("-").map(Number);
    if (bookA !== bookB) return bookA - bookB;
    return dayA - dayB;
  });
}

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedDays: [], quizScores: {}, assessmentScores: {} };
    const parsed = JSON.parse(raw) as ProgressState;
    if (!parsed.assessmentScores) parsed.assessmentScores = {};
    return parsed;
  } catch {
    return { completedDays: [], quizScores: {}, assessmentScores: {} };
  }
}

function write(state: ProgressState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getProgress(): ProgressState {
  return read();
}

export function markDayComplete(day: number, book = 1) {
  const state = read();
  if (book > 1) {
    const key = completedKey(book, day);
    if (!state.completedKeys) state.completedKeys = [];
    if (!state.completedKeys.includes(key)) {
      state.completedKeys.push(key);
      sortCompletedKeys(state.completedKeys);
    }
  } else if (!state.completedDays.includes(day)) {
    state.completedDays.push(day);
    state.completedDays.sort((a, b) => a - b);
  }
  state.lastDay = day;
  write(state);
  return state;
}

export function saveQuizScore(day: number, percent: number, book = 1) {
  const state = read();
  state.quizScores[quizScoreKey(day, book)] = percent;
  if (percent >= 70) {
    if (book > 1) {
      const key = completedKey(book, day);
      if (!state.completedKeys) state.completedKeys = [];
      if (!state.completedKeys.includes(key)) {
        state.completedKeys.push(key);
        sortCompletedKeys(state.completedKeys);
      }
    } else if (!state.completedDays.includes(day)) {
      state.completedDays.push(day);
      state.completedDays.sort((a, b) => a - b);
    }
  }
  state.lastDay = day;
  write(state);
  return state;
}

export function isBookDayComplete(book: number, day: number): boolean {
  const state = read();
  if (book > 1) {
    return Boolean(state.completedKeys?.includes(completedKey(book, day)));
  }
  return state.completedDays.includes(day);
}

export function isDayComplete(day: number, book = 1): boolean {
  return isBookDayComplete(book, day);
}

export function saveAssessmentScore(
  assessmentId: string,
  percent: number,
  passPercent = 70
) {
  const state = read();
  if (!state.assessmentScores) state.assessmentScores = {};
  state.assessmentScores[assessmentId] = percent;
  write(state);
  return { state, passed: percent >= passPercent };
}

export function getAssessmentScore(assessmentId: string): number | undefined {
  return read().assessmentScores?.[assessmentId];
}

export function isAssessmentPassed(
  assessmentId: string,
  passPercent = 70
): boolean {
  const score = getAssessmentScore(assessmentId);
  return typeof score === "number" && score >= passPercent;
}
