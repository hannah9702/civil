import { UserStudyState } from '../types/study';

const STORAGE_KEY = 'shengkao_zhixue_state_v1';

export function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultExamDate(): string {
  const now = new Date();
  const nextYear = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  return `${nextYear}-03-15`;
}

export function createDefaultState(): UserStudyState {
  return {
    version: 1,
    theme: 'light',
    examTargetName: '湖南省公务员录用考试（含财经专业加试）',
    examDate: getDefaultExamDate(),
    dailyGoalQuestions: 20,
    streakDays: 1,
    lastStudyDate: getTodayStr(),
    todayAnsweredCount: 0,
    mastery: {},
    personalNotes: {},
    questionAttempts: {},
    wrongQuestionIds: [],
    bookmarkedQuestionIds: [],
    flashcardSM2: {},
    subjectiveDrafts: {},
    imaCheckedIds: [],
    mockExamHistory: [],
    customNotes: [],
    customQuestions: [],
    customFlashcards: [],
  };
}

export function loadStudyState(): UserStudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<UserStudyState>;
    const defaults = createDefaultState();
    const merged: UserStudyState = {
      ...defaults,
      ...parsed,
      mastery: { ...defaults.mastery, ...(parsed.mastery ?? {}) },
      personalNotes: { ...defaults.personalNotes, ...(parsed.personalNotes ?? {}) },
      questionAttempts: { ...defaults.questionAttempts, ...(parsed.questionAttempts ?? {}) },
      flashcardSM2: { ...defaults.flashcardSM2, ...(parsed.flashcardSM2 ?? {}) },
      subjectiveDrafts: { ...defaults.subjectiveDrafts, ...(parsed.subjectiveDrafts ?? {}) },
      wrongQuestionIds: Array.isArray(parsed.wrongQuestionIds) ? parsed.wrongQuestionIds : [],
      bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds) ? parsed.bookmarkedQuestionIds : [],
      imaCheckedIds: Array.isArray(parsed.imaCheckedIds) ? parsed.imaCheckedIds : [],
      mockExamHistory: Array.isArray(parsed.mockExamHistory) ? parsed.mockExamHistory : [],
      customNotes: Array.isArray(parsed.customNotes) ? parsed.customNotes : [],
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      customFlashcards: Array.isArray(parsed.customFlashcards) ? parsed.customFlashcards : [],
    };

    // Reset daily counter & update streak if day changed
    const today = getTodayStr();
    if (merged.lastStudyDate !== today) {
      const prevDate = new Date(merged.lastStudyDate + 'T00:00:00');
      const curDate = new Date(today + 'T00:00:00');
      const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000));
      merged.streakDays = diffDays === 1 ? merged.streakDays + 1 : 1;
      merged.lastStudyDate = today;
      merged.todayAnsweredCount = 0;
    }

    return merged;
  } catch {
    return createDefaultState();
  }
}

export function saveStudyState(state: UserStudyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to persist study state:', e);
  }
}

export function exportStateAsJson(state: UserStudyState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `湘考智学备份_${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
